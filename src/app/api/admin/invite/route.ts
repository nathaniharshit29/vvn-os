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
  if(role?.role !== "president") return NextResponse.json({error:"President access required"},{status:403});
  const parsed = schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success) return NextResponse.json({error:"Invalid invitation details",details:parsed.error.flatten()},{status:400});
  const admin = createAdminClient();
  const {data:portfolio,error:portfolioError} = await admin.from("portfolios").select("id").eq("code",parsed.data.portfolioCode.toUpperCase()).single();
  if(portfolioError || !portfolio) return NextResponse.json({error:"Portfolio not found"},{status:404});
  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`;
  const {data:invited,error:inviteError} = await admin.auth.admin.inviteUserByEmail(parsed.data.email,{redirectTo,data:{full_name:parsed.data.fullName}});
  if(inviteError || !invited.user) return NextResponse.json({error:inviteError?.message??"Invitation failed"},{status:400});
  const {error:profileError} = await admin.from("profiles").upsert({id:invited.user.id,full_name:parsed.data.fullName,email:parsed.data.email});
  const {error:roleError} = await admin.from("user_roles").upsert({user_id:invited.user.id,role:"vp",portfolio_id:portfolio.id},{onConflict:"user_id"});
  if(profileError || roleError) return NextResponse.json({error:"Invitation sent but profile assignment failed. Check the user record and assign the role before access."},{status:500});
  return NextResponse.json({success:true,message:`Invitation sent to ${parsed.data.email}`});
}
