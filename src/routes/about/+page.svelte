<script lang="ts">
	import { Meta } from '$lib';

	const linkClass = 'underline text-primary-600 dark:text-primary-400 hover:opacity-75';
	const sponsorLogoClass = 'h-12 sm:h-20 md:h-24 lg:h-28 xl:h-32 w-auto object-contain rounded-lg';
</script>

<Meta title="About" description="CAIT" type="site" />

<h1 class="col-span-full text-center text-3xl lg:text-4xl font-bold mt-6 lg:mt-24 mb-8 text-surface-900 dark:text-surface-50">
	About
</h1>

<main class="col-span-full flex flex-col gap-12 mb-20">

	<!-- phone: a smaller logo above the text, so the text starts on the first screen; md+: text left, logo right.
	     max-w-prose keeps the lines readable on wide screens (about 65 characters) -->
	<div class="flex flex-col md:flex-row md:justify-center items-center md:items-start gap-6 md:gap-10 lg:gap-16">
		<img src="/images/about/cait_logo_big.png" alt="CAIT logo"
			 class="flex-none w-2/5 max-w-[10rem] md:max-w-none md:w-1/4 md:order-2"/>

		<div class="flex flex-col gap-4 max-w-prose md:flex-1 leading-relaxed text-surface-700 dark:text-surface-200">
			<p>
				<b>The Community Archive for Integrated Teaching (CAIT)</b> is a platform where educators from any
				discipline can share, discover, and collaborate on teaching materials. From slides and lecture
				notes to assignments and full courses, CAIT makes it easy to browse materials by topic, audience,
				or content type, and to adapt resources for your own teaching. Every resource can be refined through feedback,
				proposed changes, and collaborative editing, building a culture of transparency, peer support, and continuous improvement.
			</p>

			<p>
				CAIT began in 2023 within the Machine Learning Teachers Community at TU Delft, where a group
				of lecturers saw the need for more collaboration in developing Artificial Intelligence and Machine Learning
				course materials. This idea quickly grew into a cross-faculty working group with 10 educators from 6 TU Delft
				faculties and Erasmus University, led by
				<a href="https://www.tudelft.nl/en/staff/b.giovanardi/" target="_blank" class={linkClass}>Bianca Giovanardi</a> (Department of Aerospace Structures and Materials)
				and <a href="https://tomviering.nl/" target="_blank" class={linkClass}>Tom Viering</a> (Department of Intelligent Systems).
				Together, they defined the platform’s requirements,
				which were brought to life by Praxidike, a team of TU Delft students,
				during the CSE2000 Software Project course in summer 2024.
			</p>

			<p>
				The initiative is funded by <a href="https://convergence.nl/" target="_blank" class={linkClass}>Convergence</a>
				and the <a href="https://www.tudelft.nl/en/open-science/community" target="_blank" class={linkClass}>Open Science Community Delft</a>.
			</p>

			<p>
				<b>CAIT is built for the community, so your ideas matter!</b>
				Share your feedback at <a href="mailto:cait-ewi@tudelft.nl" class={linkClass}>cait-ewi@tudelft.nl</a>
				or request new features through our
				<a href="https://docs.google.com/forms/d/e/1FAIpQLSfB_sNXSN1K-pun8c_wJDsEvVWxl9XShATj04fVpAyXiJT-9A/viewform"
				   target="_blank" class={linkClass}>form</a>.
				Help us make CAIT a space where educators can build better teaching, together.
			</p>
		</div>
	</div>

	<!-- The sponsors in one row, all always visible. The heights are chosen so the three fit on one line at every
	     width (48px on phones up to 128px from xl); flex-wrap is only a fallback for very narrow screens. -->
	<section aria-label="Sponsors" class="flex flex-wrap justify-center items-center gap-x-8 gap-y-6 md:gap-x-10">
		<img src="/images/about/OSCDLogo.png" alt="Open Science Community Delft logo" class={sponsorLogoClass}/>
		<img src="/images/about/convergence_logo_rgb.jpg" alt="Convergence logo" class={sponsorLogoClass}/>
		<img src="/images/about/TUDelft_logo_cmyk.png" alt="TU Delft logo" class={sponsorLogoClass}/>
	</section>

</main>
