import { proxy } from "@/lib/api/proxy";


async function handler(req: Request, ctx: RouteContext<"/api/[...path]">) {
  const { path } = await ctx.params;
  return proxy(req, `/api/${path.map(encodeURIComponent).join("/")}`);
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
