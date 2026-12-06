<!-- Site footer: about CAIT with the social links, page links and contact.
     Phones: one centered column. md: the description on top, links and contact side by side below.
     lg: three columns spread over the same width as the header. -->
<script lang="ts">
    import Icon from "@iconify/svelte";

    const socialLinks = [
        { href: 'https://github.com/TeamPraxidike/CAIT', icon: 'mdi:github', label: 'CAIT on GitHub' },
        { href: 'https://www.linkedin.com/company/cait-nl', icon: 'mdi:linkedin', label: 'CAIT on LinkedIn' }
    ];
    const linkClass = 'hover:text-white hover:underline';
</script>

<footer class="w-full relative z-50 mt-16 md:mt-28 py-12 md:py-16 text-surface-400">
    <!-- same side margins as the header, so the footer lines up with the rest of the page -->
    <div class="mx-4 md:mx-8 lg:mx-16 xl:mx-32 2xl:mx-56 grid gap-10
                text-center md:text-left md:grid-cols-2
                lg:grid-cols-[minmax(0,24rem)_auto_auto] lg:justify-between">
        <section class="flex flex-col gap-4 items-center md:items-start md:col-span-2 lg:col-span-1">
            <h4>CAIT</h4>
            <p>Community Archive for Integrated Teaching: Contribute and search for
                lecture materials, assignments, exam questions and more!</p>
            <div class="flex gap-3">
                {#each socialLinks as link}
                    <a href={link.href} target="_blank" rel="noopener noreferrer"
                       aria-label={link.label} title={link.label}
                       class="text-[#8C8C8C] hover:text-white">
                        <Icon icon={link.icon} height="25" />
                    </a>
                {/each}
            </div>
        </section>

        <section class="flex flex-col gap-4 items-center md:items-start">
            <h4>Links</h4>
            <div class="flex gap-8">
                <div class="flex flex-col gap-2">
                    <a href="/about" class={linkClass}>About</a>
                    <a href="/browse" class={linkClass}>Browse</a>
                </div>
                <div class="flex flex-col gap-2">
                    <a href="/legal/privacy" class={linkClass}>Privacy</a>
                    <a href="/legal/terms" class={linkClass}>Terms</a>
                    <a href="/legal/cookies" class={linkClass}>Cookies</a>
                </div>
            </div>
        </section>

        <section class="flex flex-col gap-4 items-center md:items-start">
            <h4>Contact</h4>
            <p class="flex items-center gap-2">
                <Icon height="25" icon="mdi:email" />
                <a href="mailto:cait-ewi@tudelft.nl" class={linkClass}>cait-ewi@tudelft.nl</a>
            </p>
        </section>
    </div>
</footer>

<style lang="css">
  footer {
    background-color: #222222;
  }

  h4 {
    color: #ffffff;
  }

  p {
    color: #8C8C8C;
  }
</style>
