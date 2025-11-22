import axios, { AxiosRequestConfig } from 'axios'
import { config } from '../core/config.js'

export interface HttpResponse {
	status: number
	data: string
	headers: Record<string, string>
}

export class HttpClient {
	static async fetch(
		url: string,
		options: AxiosRequestConfig = {}
	): Promise<HttpResponse> {
		const response = await axios.get(url, {
			timeout: config.timeout,
			headers: {
				'User-Agent': config.userAgent,
				...options.headers,
			},
			maxRedirects: 5,
			validateStatus: () => true,
			...options,
		})

		return {
			status: response.status,
			data: response.data,
			headers: response.headers as Record<string, string>,
		}
	}
}
