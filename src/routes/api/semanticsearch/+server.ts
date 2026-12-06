import { verifyAuth } from '$lib/database/auth';
import { performCosineSimilarityWithHNSWIndex } from '$lib/database/file';
import { model } from '$lib/similarityIndex.mjs';
import { getMaterialForFile } from '$lib/database/material';
import { coverPicFetcher, profilePicFetcher } from '$lib/database/file';
import { preprocessTextLight } from '$lib/FileSimilarityUtils/textProcessor.mjs';

export type SemanticSearchResult = {
	similarity: number;
	content: string;
	filePath: string;
	fileTitle: string;
	publication: { id: number, title: string };
	publisher: { username: string, firstName: string, lastName: string };
};

export async function POST({ request , locals}) {
	const authError = await verifyAuth(locals);
	if (authError) return authError;

	const body = await request.json();

	const queryTextRaw = body.message;

	const queryText = preprocessTextLight(queryTextRaw);

	try {

		const embeddedText = await model.computeEmbeddingSingleText(queryText);

		const topResults = await performCosineSimilarityWithHNSWIndex(embeddedText);

		const topResultsWithMaterials = await Promise.all(
			topResults.map(async (r) => {
				const fileWithMaterial = await getMaterialForFile(r.filePath);
				if (!fileWithMaterial?.material) return null;
				const material = fileWithMaterial.material;

				return {
					similarity: r.similarity,
					content: r.content,
					filePath: r.filePath,
					fileTitle: fileWithMaterial.title,
					...material,
					publisher: {
						...material.publication.publisher,
						profilePicData: (await profilePicFetcher(
							material.publication.publisher.profilePic
						)).data,
					},
					coverPicData: (await coverPicFetcher(
						material.encapsulatingType,
						material.publication.coverPic
					)).data,
				};
			})
		);

		const results: SemanticSearchResult[] = topResultsWithMaterials.filter((r) => r !== null);

		return new Response(JSON.stringify({ results }), {
			status: 200,
		});
	} catch (error) {
		console.log(error);
		return new Response(JSON.stringify({ error: 'Server Error' }), {
			status: 500,
		});
	}
}

