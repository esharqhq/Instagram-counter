import { NextRequest, NextResponse } from "next/server";
import { cfg } from "@/lib/config";
import { assignedAccounts, exchangeCode } from "@/lib/ig";
import { setSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let c: ReturnType<typeof cfg>;
  try {
    c = cfg();
  } catch {
    return NextResponse.redirect(new URL("/?err=config", req.url));
  }
  const back = (q: string) => {
    const res = NextResponse.redirect(new URL(`/?${q}`, c.appUrl));
    res.cookies.set("ig_state", "", { path: "/", maxAge: 0 });
    return res;
  };

  const sp = req.nextUrl.searchParams;
  if (sp.get("error")) return back("err=denied");

  const code = sp.get("code")?.replace(/#_$/, "");
  const state = sp.get("state");
  if (!code || !state || state !== req.cookies.get("ig_state")?.value) return back("err=state");

  try {
    const token = await exchangeCode(code, c);
    const accounts = await assignedAccounts(token);
    if (!accounts.length) return back("err=noaccount");

    const res = back("ok=1");
    setSession(res, { t: token, ig: accounts[0].id, iat: Date.now() });
    return res;
  } catch (e) {
    console.error(e);
    return back("err=token");
  }
}


// 76fsekR@JWd&qzU

//Rd?PRH6z_/5!Q8K