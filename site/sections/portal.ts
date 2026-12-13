import { html } from "../html.ts";

/**
 * Bridge from the light projects sheet into the dark one below, shown only with full motion:
 * the gear train from the top of the page turns into view, then the mint gear's hub opens until the screen is dark.
 */
export function portal() {
	return html`<div class="portal" aria-hidden="true" data-portal>
	<div class="portal__paper"></div>
	<div class="portal__stage" data-portal-stage>
		<svg class="gears portal__gears" viewBox="0 0 600 470" data-portal-gears></svg>
		<span class="portal__ring" data-portal-ring></span>
		<span class="portal__disc" data-portal-disc></span>
	</div>
	<span class="portal__surface" data-theme="dark" data-portal-surface></span>
</div>`;
}
