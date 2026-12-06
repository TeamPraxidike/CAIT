import type { UserForm } from '$lib/database';
import type {Actions, PageServerLoad} from './$types';
import { fail, redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ parent, locals }) => {
	const { user } = await parent();

	if (!locals.user) throw redirect(303, '/signin');
	if (locals.user.id !== user.id) throw redirect(303, `/${user.username}`);

	return {};
};

export const actions = {
	edit: async ({ request, fetch, locals }) => {
		const session = await locals.safeGetSession();
		if (!session || !session.user) throw redirect(303, '/signin');

		const formData = await request.formData();

		const id = formData.get('userId');
		const firstName = formData.get('firstName')?.toString();
		const lastName = formData.get('lastName')?.toString();
		const aboutMe = formData.get('aboutMe')?.toString() || '';
		const email = formData.get('email')?.toString() || '';

		if (!id || !firstName || !lastName)
			return fail(400, { status: 400, message: 'First name and last name are required' });

		const profilePicFile = formData.get('profilePicSet');
		let profilePic = null;

		if (profilePicFile instanceof File) {
			const buffer = await profilePicFile.arrayBuffer();
			const info = Buffer.from(buffer).toString('base64'); //correct
			profilePic = {
				type: profilePicFile.type,
				info,
			};
		}

		const user: UserForm = {
			metaData: {
				firstName,
				lastName,
				email,
				aboutMe,
			},
			profilePic,
		};

		const res = await fetch(`/api/user/${id}`, {
			method: 'PUT',
			body: JSON.stringify(user),
		});
		if (!res.ok) {
			return fail(res.status, { status: res.status, message: 'Could not update the profile' });
		}
		const newUser = await res.json();

		// the username is sent back because a name change also changes it (see editUser)
		return { success: true, username: newUser.username as string };
	},

} satisfies Actions;
