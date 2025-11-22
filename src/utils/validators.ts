import { z } from 'zod'

const urlSchema = z.string().url()

export class UrlValidator {
	static isValid(url: string): boolean {
		return urlSchema.safeParse(url).success
	}

	static normalize(url: string): string {
		if (!url.startsWith('http://') && !url.startsWith('https://')) {
			return `https://${url}`
		}
		return url
	}

	static getDomain(url: string): string {
		const parsed = new URL(url)
		return parsed.hostname
	}
}
