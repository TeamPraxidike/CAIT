// A new account's username starts as a uuid (the default of User.username in the Prisma schema).
// Right after sign-up it is replaced by a name-based one (see editUser in $lib/database/user).
export const UUID_USERNAME_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isPlaceholderUsername = (username: string): boolean => UUID_USERNAME_REGEX.test(username);
