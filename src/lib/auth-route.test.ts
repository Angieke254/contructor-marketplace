import { describe, expect, it, vi, beforeEach } from "vitest";
import type { Session } from "next-auth";

// `requireActiveUserInRoute` pulls in NextResponse + @prisma/client at
// module load, which fails under jsdom because `Response` etc. don't
// exist there. Stub them via vitest-shims (see vitest.config.ts).

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/prisma";

const mockFindUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;

const fakeSession = (id: string): Session =>
  ({
    user: { id, name: "Test", email: "t@x.com", role: "CLIENT" },
    expires: new Date(Date.now() + 60_000).toISOString(),
  }) as Session;

describe("requireActiveUserInRoute", () => {
  beforeEach(() => {
    mockFindUnique.mockReset();
  });

  it("returns 401 when session is null", async () => {
    const r = await requireActiveUserInRoute(null);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(401);
      const body = await r.response.json();
      expect(body.error).toBe("Not authenticated");
    }
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it("returns 401 when session has no user.id", async () => {
    const r = await requireActiveUserInRoute({} as Session);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.response.status).toBe(401);
  });

  it("returns 401 when the user row has been deleted (orphaned JWT)", async () => {
    mockFindUnique.mockResolvedValueOnce(null);
    const r = await requireActiveUserInRoute(fakeSession("u1"));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(401);
      const body = await r.response.json();
      expect(body.error).toBe("Not authenticated");
    }
  });

  it("returns 403 when user is suspended", async () => {
    mockFindUnique.mockResolvedValueOnce({ suspended: true });
    const r = await requireActiveUserInRoute(fakeSession("u1"));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(403);
      const body = await r.response.json();
      expect(body.error).toBe("Account suspended");
    }
    expect(mockFindUnique).toHaveBeenCalledWith({
      where: { id: "u1" },
      select: { suspended: true },
    });
  });

  it("returns ok + session for an active user", async () => {
    mockFindUnique.mockResolvedValueOnce({ suspended: false });
    const session = fakeSession("u-active");
    const r = await requireActiveUserInRoute(session);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.session).toBe(session);
  });
});