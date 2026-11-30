import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({ email:z.string().email(), fullName:z.string().min(2).max(100), role:z.literal("vp"), portfolioCode:z.string().min(2).max(12) });
export async function POST(request:Request) {
  const supabase = await createClient();
  const {data:{user}} = await supabase.auth.getUser();
  if(!user) return NextResponse.json({error:"Unauthenticated"},{status:401});
  const {data:role} = await supabase.from("user_roles").select("role").eq("user_id",user.id).maybeSingle();
  const isPresident = role?.role === "president" || user.app_metadata?.role === "president";
  if(!isPresident) return NextResponse.json({error:"President access required"},{status:403});
  const parsed = schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success) return NextResponse.json({error:"Invalid invitation details",details:parsed.error.flatten()},{status:400});
  const admin = createAdminClient();
  const {data:portfolio,error:portfolioError} = await supabase
    .from("portfolios")
    .select("id")
    .ilike("code", parsed.data.portfolioCode)
    .maybeSingle();
  if(portfolioError || !portfolio) return NextResponse.json({error:"Portfolio not found"},{status:404});
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const appUrl = configuredAppUrl && !configuredAppUrl.includes("localhost")
    ? configuredAppUrl.replace(/\/$/, "")
    : "https://vvn-os.vercel.app";
  const redirectTo = `${appUrl}/auth/callback`;
  const invitedMetadata = {
    full_name: parsed.data.fullName,
    role: "vp",
    portfolio_code: parsed.data.portfolioCode,
  };
  const {data:invited,error:inviteError} = await admin.auth.admin.inviteUserByEmail(
    parsed.data.email,
    { redirectTo, data: invitedMetadata }
  );
  let invitedUser = invited?.user;
  let setupLink: string | null = null;

  if (inviteError || !invitedUser) {
    console.error("VVN OS invitation email error:", inviteError);

    const {data:linkData,error:linkError} = await admin.auth.admin.generateLink({
      type:"invite",
      email:parsed.data.email,
      options:{redirectTo,data:invitedMetadata}
    });

    if (linkError || !linkData?.user) {
      return NextResponse.json({
        error:linkError?.message ?? "Could not create the invited account"
      },{status:400});
    }

    invitedUser = linkData.user;
    setupLink = linkData.properties?.action_link ?? null;
  }

  const {error:metadataError} = await admin.auth.admin.updateUserById(invitedUser.id, {
    user_metadata: invitedMetadata,
    app_metadata: {
      role: "vp",
      portfolio_code: parsed.data.portfolioCode,
    },
  });

  if (metadataError) {
    return NextResponse.json({error:`Account created but role metadata failed: ${metadataError.message}`},{status:500});
  }

  return NextResponse.json(setupLink
    ? {success:true,message:`Account created for ${parsed.data.email}. Copy and share the secure activation link.`,setupLink}
    : {success:true,message:`Invitation sent to ${parsed.data.email}`}
  );
}
