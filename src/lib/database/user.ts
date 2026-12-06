import { prisma } from '$lib/database';
import { isPlaceholderUsername } from '$lib/util/username';
import { Prisma, UserRole } from '@prisma/client';
import type { EmailVisibility } from '@prisma/client';


export type TUserWithPostsAndProfilePic = Prisma.UserGetPayload<{
	include: {
		posts: {
			include: {
				tags: true;
			};
		};
		profilePic: true;
	};
}> | null;

export type UserSanitized = {
	firstName: string;
	lastName: string;
	username: string;
	aboutMe: string;
	profilePic: any;
	reputation: number;
}

export type LikesOfUser = Prisma.UserGetPayload<{select: {liked: true}}>;

export type LikedComments = Prisma.UserGetPayload<{
	select: {
		likedComments: true,
	}
}>;

export type LikedReplies = Prisma.UserGetPayload<{
	select: {
		likedReplies: true,
	}
}>;

export type UserPosts = Prisma.UserGetPayload<{
	include: {
		posts: true,
		profilePic: true,
	}
}>;

export type TUserWithProfilePic = Prisma.UserGetPayload<{
	include: {
		profilePic: true,
	}
}> | null;

export type User = Prisma.UserGetPayload<true>;

/**
 * Adds a new user to the database. Generates a unique username based on the user's first and last name.
 *
 * @param data
 * @param prismaContext
 */
export async function createUser(
	data: {
		firstName: string;
		lastName: string;
		email: string;
	},
	prismaContext: Prisma.TransactionClient = prisma,
): Promise<User> {
	const username = await generateUsername(data.firstName, data.lastName);
	return prismaContext.user.create({
		data: {
			firstName: data.firstName,
			lastName: data.lastName,
			username: username,
			email: data.email,
			isAdmin: false,
		},
	});
}

/**
 * Generates a unique username
 *
 * The way the username is generated is the following:
 * If the there is no other user with the same first and last name, the username is the concatenation of the first and last name.
 * If there are other users with the same first and last name, the username is the concatenation of the first and last name concatenated with an underscore and a number.
 * This number is the maximum number that someone with the same first and last name has in their username plus 1.
 * So for example the first Vasko Guenov I add would have a username VaskoGuenov, the second would have VaskoGuenov_2, the third VaskoGuenov_3 and so on.
 * This ensures that if I delete user VaskoGuenov_2, the next user with the same name would be VaskoGuenov_4. I did not see a point in having
 * complex logic to take up the smallest number available.
 *
 * Whitespace is removed, since the username is part of the profile and publication URLs ("Ann Marie" + "Smith" -> AnnMarieSmith).
 *
 * @param firstName
 * @param lastName
 * @param excludeUserId the user the name is generated for, so they don't count themselves (not set for a new user)
 */
async function generateUsername(firstName: string, lastName: string, excludeUserId?: string) {
	const otherUsers: User[] = await prisma.user.findMany({
		where: {
			firstName: firstName,
			lastName: lastName,
			...(excludeUserId && { id: { not: excludeUserId } }),
		},
	});

	let maxNumber: number = otherUsers.length > 0 ? 1 : 0;

	otherUsers.forEach((user) => {
		const num = parseInt(user.username.split('_')[1]);
		if (!isNaN(num) && num > maxNumber) {
			maxNumber = num;
		}
	});

	const base = (firstName + lastName).replace(/\s+/g, '');
	return maxNumber == 0 ? base : base + '_' + (maxNumber + 1);
}


/**
 * Returns the user with the given id.
 * @param id
 * @param prismaContext
 */
export async function getUserById(
	id: string,
	prismaContext: Prisma.TransactionClient = prisma,
): Promise<TUserWithPostsAndProfilePic> {
	return prismaContext.user.findUnique({
		where: { id },
		include: {
			posts: {
				include: {
					tags: true,
				},
			},
			profilePic: true,
		},
	});
}

export async function getUserByUsername(
	username: string,
	prismaContext: Prisma.TransactionClient = prisma,
): Promise<TUserWithPostsAndProfilePic | null> {
	return prismaContext.user.findUnique({
		where: { username },
		include: {
			posts: {
				include: {
					tags: true,
				},
			},
			profilePic: true,
		},
	});
}

/**
 * Deletes a user from the database
 * @param userId
 * @param prismaContext
 */
export async function deleteUser(
	userId: string,
	prismaContext: Prisma.TransactionClient = prisma,
): Promise<TUserWithProfilePic> {
	return prismaContext.user.delete({
		where: {
			id: userId,
		},
		include: {
			profilePic: true,
		},
	});
}

export type userEditData = {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	aboutMe: string;
};

/**
 * Edits user information
 * @param user
 * @param prismaContext
 */
export async function editUser(
	user: userEditData,
	prismaContext: Prisma.TransactionClient = prisma,
): Promise<User> {
	const firstName = user.firstName.trim();
	const lastName = user.lastName.trim();

	const dbUser = await prismaContext.user.findUnique({
		where: { id: user.id },
		select: { firstName: true, lastName: true, username: true },
	});

	// The username is part of every profile and publication URL, so it only changes when it has to:
	// when it is still the placeholder from sign-up, or when the first and/or last name changes.
	// If the user doesn't exist, nothing is generated and the update below fails with "not found" (P2025, a 404 in the API).
	let username: string | undefined = undefined;
	if (dbUser) {
		const isPlaceholder = isPlaceholderUsername(dbUser.username);
		const nameChanged = dbUser.firstName.trim() !== firstName || dbUser.lastName.trim() !== lastName;
		if (isPlaceholder || nameChanged) {
			username = await generateUsername(firstName, lastName, user.id);
		}
	}

	return prismaContext.user.update({
		where: {
			id: user.id,
		},
		data: {
			firstName,
			lastName,
			email: user.email,
			// left out when undefined, so the current username stays
			...(username && { username }),
			aboutMe: user.aboutMe,
		},
	});
}

export async function setEmailVisibility(
	userId: string,
	visibility: EmailVisibility,
	prismaContext: Prisma.TransactionClient = prisma,
): Promise<User> {
	return prismaContext.user.update({
		where: { id: userId },
		data: {
			emailVisibility: visibility,
			emailVisibilityPrompted: true,
		},
	});
}

/**
 * Increases the reputation with number amount of points of the user with id userId
 * @param userId - the id of the user receiving points
 * @param number - the reputation points to be added
 * @param prismaContext
 */

export async function updateReputation(
	userId: string,
	number: number,
	prismaContext: Prisma.TransactionClient = prisma,
): Promise<User> {
	return prismaContext.user.update({
		where: {
			id: userId,
		},
		data: {
			reputation: {
				increment: number,
			},
		},
	});
}

/**
 * Used to like/unlike a publication
 * Checks whether the user has already liked it and does the right action based on that (like or unlike)
 *
 * @param userId
 * @param publicationId
 */
export async function likePublication(userId: string, publicationId: number) {
	const liked = await getLikedPublications(userId);
	if (liked === null) throw Error('Liked publications were not found');
	if (liked.liked.map((x) => x.id).includes(publicationId)) {
		await unlike(userId, publicationId);
		return 'Publication unliked successfully';
	} else {
		await like(userId, publicationId);
		return 'Publication liked successfully';
	}
}

/**
 * Method for liking a publication, adds it to the user's liked and increases the counter in the publication atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param publicationId
 */
async function like(userId: string, publicationId: number) {
	await prisma.$transaction(async (prismaTransaction: Prisma.TransactionClient) => {
		await prismaTransaction.user.update({
			where: {
				id: userId,
			},
			data: {
				liked: {
					connect: {
						id: publicationId,
					},
				},
			},
		});
		await prismaTransaction.publication.update({
			where: {
				id: publicationId,
			},
			data: {
				likes: {
					increment: 1,
				},
			},
		});
	});
}

/**
 * Method for unliking a publication, removes it from the user's liked and decreases the counter in the publication atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param publicationId
 */
async function unlike(userId: string, publicationId: number) {
	await prisma.$transaction(async (prismaTransaction: Prisma.TransactionClient) => {
		await prismaTransaction.user.update({
			where: {
				id: userId,
			},
			data: {
				liked: {
					disconnect: {
						id: publicationId,
					},
				},
			},
		});
		await prismaTransaction.publication.update({
			where: {
				id: publicationId,
			},
			data: {
				likes: {
					decrement: 1,
				},
			},
		});
	});
}

/**
 * returns a list with all liked publications of a user
 * @param userId
 */
export async function getLikedPublications(userId: string): Promise<LikesOfUser> {
	return prisma.user.findUnique({
		where: {
			id: userId,
		},
		select: {
			liked: true,
		},
	});
}

export async function isPublicationLiked(
	userId: string,
	publicationId: number,
) {
	const liked = await prisma.user.findUnique({
		where: {
			id: userId,
		},
		select: {
			liked: {
				where: {
					id: publicationId,
				},
			},
		},
	});

	if (liked === null) return false;
	return liked.liked.length > 0;
}

/**
 * Used to like/unlike a comment
 * Checks whether the user has already liked it and does the right action based on that (like or unlike)
 *
 * @param userId
 * @param commentId
 */
export async function likesCommentUpdate(userId: string, commentId: number) {
	const liked = await getLikedComments(userId);
	if (liked === null) throw Error('Liked comment were not found');
	if (liked.likedComments.map((x) => x.id).includes(commentId)) {
		await unlikeComment(userId, commentId);
		return 'Comment unliked successfully';
		// return liked.liked
	} else {
		await likeComment(userId, commentId);
		return 'Comment liked successfully';
	}
}

/**
 * Method for liking a comment, adds it to the user's likedComments and increases the counter in the comment atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param commentId
 */
async function likeComment(userId: string, commentId: number) {
	await prisma.$transaction(async (prismaTransaction: Prisma.TransactionClient) => {
		await prismaTransaction.user.update({
			where: {
				id: userId,
			},
			data: {
				likedComments: {
					connect: {
						id: commentId,
					},
				},
			},
		});
		await prismaTransaction.comment.update({
			where: {
				id: commentId,
			},
			data: {
				likes: {
					increment: 1,
				},
			},
		});
	});
}

/**
 * Method for unliking a comment, removes it from the user's likedComments and decreases the counter in the comment atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param commentId
 */
async function unlikeComment(userId: string, commentId: number) {
	await prisma.$transaction(async (prismaTransaction: Prisma.TransactionClient) => {
		await prismaTransaction.user.update({
			where: {
				id: userId,
			},
			data: {
				likedComments: {
					disconnect: {
						id: commentId,
					},
				},
			},
		});
		await prismaTransaction.comment.update({
			where: {
				id: commentId,
			},
			data: {
				likes: {
					decrement: 1,
				},
			},
		});
	});
}


/**
 * returns a list with all liked comment of a user
 * @param userId
 */
export async function getLikedComments(userId: string): Promise<LikedComments> {
	return prisma.user.findUnique({
		where: {
			id: userId,
		},
		select: {
			likedComments: true,
		},
	});
}

/**
 * Used to like/unlike a reply
 * Checks whether the user has already liked it and does the right action based on that (like or unlike)
 *
 * @param userId
 * @param replyId
 */
export async function likesReplyUpdate(userId: string, replyId: number) {
	const liked = await getLikedReplies(userId);
	if (liked === null) throw Error('Liked reply were not found');
	if (liked.likedReplies.map((x) => x.id).includes(replyId)) {
		await unlikeReply(userId, replyId);
		return 'Reply unliked successfully';
		// return liked.liked
	} else {
		await likeReply(userId, replyId);
		return 'Reply liked successfully';
	}
}

/**
 * Method for liking a reply, adds it to the user's likedReplies and increases the counter in the reply atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param replyId
 */
async function likeReply(userId: string, replyId: number) {
	await prisma.$transaction(async (prismaTransaction: Prisma.TransactionClient) => {
		await prismaTransaction.user.update({
			where: {
				id: userId,
			},
			data: {
				likedReplies: {
					connect: {
						id: replyId,
					},
				},
			},
		});
		await prismaTransaction.reply.update({
			where: {
				id: replyId,
			},
			data: {
				likes: {
					increment: 1,
				},
			},
		});
	});
}

/**
 * Method for unliking a reply, removes it from the user's likedReplies and decreases the counter in the reply atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param replyId
 */
async function unlikeReply(userId: string, replyId: number) {
	await prisma.$transaction(async (prismaTransaction: Prisma.TransactionClient) => {
		await prismaTransaction.user.update({
			where: {
				id: userId,
			},
			data: {
				likedReplies: {
					disconnect: {
						id: replyId,
					},
				},
			},
		});
		await prismaTransaction.reply.update({
			where: {
				id: replyId,
			},
			data: {
				likes: {
					decrement: 1,
				},
			},
		});
	});
}

/**
 * returns a list with all liked reply of a user
 * @param userId
 */
export async function getLikedReplies(userId: string): Promise<LikedReplies> {
	return prisma.user.findUnique({
		where: {
			id: userId,
		},
		select: {
			likedReplies: true,
		},
	});
}

export async function isReported(userId: string, publicationId: number): Promise<boolean> {
	return prisma.user.findUnique({
		where: {
			id: userId
		},
		select: {
			reported: {
				where: {
					id: publicationId,
				},
				select: {
					id: true,
				},
			},
		}
	}).then((reported: {reported: {id: number}[]} )=> {
		if(reported === null) throw new Error("Unable to fetch reported applications")
		return reported.reported.map(x => x.id).includes(publicationId);
	});
}

export async function getUserMemberSince(userId: string): Promise<Date | null> {
	// A User row shares its id with auth.users (see the on_auth_user_created
	// trigger), so auth.users.created_at is the account's registration date.
	const rows = await prisma.$queryRaw<{ created_at: Date }[]>`
		SELECT created_at FROM auth.users WHERE id = ${userId}::uuid
	`;
	return rows[0]?.created_at ?? null;
}

export async function isAdmin(userId: string): Promise<boolean> {
	const user = await prisma.user.findUnique({
		where: { id: userId },
		select: { isAdmin: true, role: true },
	});
	return user?.isAdmin === true || user?.role === UserRole.ADMIN;
}

/**
 * Moderators and administrators can manage content they do not own.
 * Keep the legacy isAdmin check until that column is removed.
 */
export async function canModerate(userId: string): Promise<boolean> {
	const user = await prisma.user.findUnique({
		where: { id: userId },
		select: { isAdmin: true, role: true },
	});

	return user?.isAdmin === true ||
		user?.role === UserRole.MODERATOR ||
		user?.role === UserRole.ADMIN;
}

export async function reportPublication(userId: string, publicationId: number) {
	const reported = await prisma.publication.findUnique({
		where: {
			id: publicationId
		},
		select: {
			reportedBy: true
		}
	});
	if (reported === null) throw Error('Reported publications were not found');
	if (reported.reportedBy.map((x: User) => x.id).includes(userId)) {
		await unreport(userId, publicationId);
		return 'Publication unreported successfully';
	} else {
		await report(userId, publicationId);
		return 'Publication reported successfully';
	}
}


/**
 * Method for liking a reply, adds it to the user's likedReplies and increases the counter in the reply atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param publicationId
 */
async function report(userId: string, publicationId: number) {
	await prisma.user.update({
		where: {
			id: userId,
		},
		data: {
			reported: {
				connect: {
					id: publicationId,
				},
			},
		},
	});
}

/**
 * Method for unliking a reply, removes it from the user's likedReplies and decreases the counter in the reply atomically
 * Does not check whether the user has already liked it, so should not be used just by itself
 *
 * @param userId
 * @param publicationId
 */
async function unreport(userId: string, publicationId: number) {
	await prisma.user.update({
		where: {
			id: userId,
		},
		data: {
			reported: {
				disconnect: {
					id: publicationId,
				},
			},
		},
	});
}


export async function getTopKUsers(k: number): Promise<UserSanitized[]> {
	return prisma.user.findMany({
		take: k,
		orderBy: {
			reputation: 'desc',
		},
		select: {
			firstName: true,
			lastName: true,
			username: true,
			aboutMe: true,
			profilePic: true,
			reputation: true
		}
	})
}
