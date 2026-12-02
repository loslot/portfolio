import { proxy } from "@/lib/api/proxy";


export async function GET(req: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const { path } = await ctx.params;
  return proxy(req, `/uploads/${path.map(encodeURIComponent).join("/")}`);
}
