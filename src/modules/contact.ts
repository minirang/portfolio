import type { Cleanup } from "../lib/motion";

export function initContact(): Cleanup {
	const controller = new AbortController();
	const status = document.querySelector<HTMLElement>("[data-copy-status]");

	document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach((button) => {
		const label = button.querySelector<HTMLElement>("[data-copy-label]");
		const original = label?.textContent ?? "";
		let timer = 0;

		const copy = async () => {
			const copied = await navigator.clipboard
				.writeText(button.dataset.copy ?? "")
				.then(() => true)
				.catch(() => false);

			button.classList.toggle("is-done", copied);
			if (label) label.textContent = copied ? "복사했습니다" : "복사 실패";
			if (status) {
				status.textContent = copied
					? "이메일 주소를 복사했습니다."
					: "복사하지 못했습니다. 주소를 직접 선택해 복사해 주세요.";
			}

			window.clearTimeout(timer);
			timer = window.setTimeout(() => {
				if (label) label.textContent = original;
				button.classList.remove("is-done");
			}, 2200);
		};

		button.addEventListener("click", () => void copy(), { signal: controller.signal });
	});

	return () => controller.abort();
}
