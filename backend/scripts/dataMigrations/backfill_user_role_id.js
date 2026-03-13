/**
 * Data migration: backfill User.roleId from User.role (legacy enum).
 * Run this before making roleId required and removing the role column.
 * Idempotent: only updates users where roleId is null.
 * @param {import('@prisma/client').PrismaClient} prisma
 */
export async function backfill_user_role_id(prisma) {
  const roleNames = [
    'admin',
    'management',
    'meter_user',
    'capturer',
    'user',
    'sales_agent',
  ];
  const roles = await prisma.appRole.findMany({
    where: { name: { in: roleNames } },
    select: { id: true, name: true },
  });
  const nameToId = Object.fromEntries(roles.map((r) => [r.name, r.id]));

  let updated = 0;
  for (const roleName of roleNames) {
    const roleId = nameToId[roleName];
    if (!roleId) continue;
    const result = await prisma.user.updateMany({
      where: { role: roleName, roleId: null },
      data: { roleId },
    });
    updated += result.count;
  }
  return updated;
}
