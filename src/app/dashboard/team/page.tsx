import { requirePresident } from "@/lib/auth";
import { InviteForm } from "@/components/invite-form";
export default async function TeamPage(){await requirePresident();return <div className="max-w-2xl space-y-5"><div><p className="text-sm font-semibold text-blue-700">ADMINISTRATION</p><h1 className="text-3xl font-bold mt-1">EB & Invitations</h1><p className="text-slate-500 mt-2">Invite a VP to the private VVN workspace and assign their portfolio.</p></div><InviteForm/></div>}
