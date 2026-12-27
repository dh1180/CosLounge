// Loopback-only Supabase fixture for the production browser test. No real account or credentials.
import http from "node:http";

export const site = "http://127.0.0.1:4264";
export const api = "http://127.0.0.1:4263";
const id = n => "f0000000-0000-4000-9000-" + String(n).padStart(12, "0");
export const postId = id(99);
const member = {
  id: id(3), aud: "authenticated", role: "authenticated",
  email: "qa@example.invalid", app_metadata: { provider: "email" }, user_metadata: {},
};
const now = Math.floor(Date.now() / 1000);
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const token = [
  encode({ typ: "JWT", alg: "HS256" }),
  encode({ sub: member.id, aud: member.aud, exp: now + 3600, iat: now, role: member.role }),
  encode("local-fixture"),
].join(".");

const profiles = ["alpha", "beta", "member", "pending"].map((handle, index) => ({
  id: id(index + 1), handle, nickname: ["라운지", "테스트", "회원전용테스터", "미완료"][index],
  visibility: index === 2 ? "members_only" : "public", onboarding_completed: index !== 3,
  bio: "소개" + index, avatar_url: index === 0 ? api + "/missing" : null,
  roles: [index === 1 ? "spectator" : "cosplayer"], age_group: index === 0 ? "minor" : "adult",
  region: "서울", main_genres: ["테스트작품"], x_handle: index === 0 ? "test_x" : null,
  bumped_at: new Date().toISOString(), user_tendencies: [], user_portfolio_photos: [],
}));

export function makeFixture() {
  const state = { mode: "ok", saved: null, post: null };
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, api);
    const path = url.pathname;
    const query = Object.fromEntries(url.searchParams);
    const signed = req.headers.authorization === "Bearer " + token;
    const send = (body, status = 200) => {
      res.writeHead(status, {
        "Access-Control-Allow-Origin": site,
        "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
        "Access-Control-Allow-Headers": req.headers["access-control-request-headers"] || "*",
        "Content-Type": "application/json", "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(body));
    };
    if (req.method === "OPTIONS") return send(null, 204);
    if (path === "/missing") return send(null, 404);
    if (path === "/auth/v1/token") return send({
      access_token: token, expires_in: 3600, expires_at: now + 3600, token_type: "bearer",
      refresh_token: "test-fixture", user: member,
    });
    if (path === "/auth/v1/user") return signed ? send(member) : send({ message: "No session" }, 401);
    if (path === "/auth/v1/logout") {
      return state.mode === "logout-failure" ? send({ message: "Try again" }, 400) : send(null, 204);
    }
    if (req.method === "POST" || req.method === "PATCH") {
      if (!signed) return send({ message: "No session" }, 401);
      let body = "";
      for await (const chunk of req) body += chunk;
      const data = JSON.parse(body);
      const me = profiles.find(row => row.id === member.id);
      if (path === "/rest/v1/rpc/save_profile" && data.p_profile?.id === member.id) {
        if (state.mode === "write-failure") return send({ message: "Write failed" }, 400);
        state.saved = data;
        Object.assign(me, data.p_profile, { user_tendencies: [data.p_tendency] });
        return send(me.id);
      }
      if (path === "/rest/v1/users" && query.id === "eq." + me.id && data.visibility) {
        me.visibility = data.visibility;
        return send({ id: me.id });
      }
      if (path === "/rest/v1/community_posts" && data.author_id === member.id) {
        state.post = { ...data, created_at: new Date().toISOString() };
        return send({ id: data.id, image_urls: [] });
      }
      return send({ message: "Unexpected write" }, 400);
    }
    if (path === "/rest/v1/users") {
      const fields = query.select || "";
      if ((state.mode === "failure" && fields.includes("open_chat_url")) ||
          (state.mode === "partial" && fields.includes("user_tendencies"))) {
        return send({ message: "Database unavailable" }, 403);
      }
      if (state.mode === "empty") return send([]);
      let rows = profiles.filter(user => signed || user.visibility === "public");
      for (const key of ["visibility", "onboarding_completed", "id"]) {
        if (query[key]) rows = rows.filter(row => query[key] === "eq." + row[key]);
      }
      if (query.handle) rows = rows.filter(row => query.handle.endsWith("." + row.handle));
      const result = rows.map(row => Object.fromEntries(Object.entries(row)
        .filter(([key]) => fields.includes(key) || fields === "*")));
      return send(req.headers.accept?.includes("object") ? result[0] : result);
    }
    if (path === "/rest/v1/community_posts") return send([...(state.post && signed ? [state.post] : []), {
      id: postId, author_id: id(1), visibility: "public", board: "free", title: "테스트 글",
      content: "안녕하세요", tags: ["테스트"], comment_count: 1, created_at: new Date().toISOString(),
    }]);
    if (path === "/rest/v1/community_comments") return send([{
      id: id(98), author_id: id(2), post_id: postId, body: "공유 댓글 확인", created_at: new Date().toISOString(),
    }]);
    return send([]);
  });
  return { state, server };
}
