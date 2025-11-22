import { BaseAudit } from './base.js'
import { AuditConfig, AuditResult } from '../core/types.js'
import https from 'https'
import tls from 'tls'

interface CertificateInfo {
	valid: boolean
	validFrom: string | null
	validTo: string | null
	daysUntilExpiry: number | null
	issuer: string | null
}

export class SSLAudit extends BaseAudit {
	name = 'SSL Сертификат'
	maxScore = 15

	async run(config: AuditConfig): Promise<AuditResult> {
		const issues: AuditResult['issues'] = []
		let score = this.maxScore

		const url = new URL(config.url)

		if (url.protocol !== 'https:') {
			issues.push({
				severity: 'critical',
				message: 'Сайт не использует HTTPS',
				recommendation:
					'Установите SSL сертификат и настройте редирект с HTTP на HTTPS',
			})
			return this.createResult(0, issues)
		}

		try {
			const certInfo = await this.checkCertificate(url.hostname)

			if (!certInfo.valid) {
				score -= 15
				issues.push({
					severity: 'critical',
					message: 'SSL сертификат недействителен или истек',
					recommendation: 'Немедленно обновите SSL сертификат',
				})
			}

			if (certInfo.daysUntilExpiry !== null && certInfo.daysUntilExpiry < 30) {
				score -= 5
				issues.push({
					severity: 'warning',
					message: `SSL сертификат истекает через ${certInfo.daysUntilExpiry} дней`,
					recommendation: 'Обновите SSL сертификат в ближайшее время',
				})
			}

			return this.createResult(Math.max(0, score), issues, {
				validFrom: certInfo.validFrom,
				validTo: certInfo.validTo,
				daysUntilExpiry: certInfo.daysUntilExpiry,
				issuer: certInfo.issuer,
			})
		} catch (error) {
			issues.push({
				severity: 'critical',
				message: `Проверка SSL не удалась: ${
					error instanceof Error ? error.message : 'Неизвестная ошибка'
				}`,
			})
			return this.createResult(0, issues)
		}
	}

	private checkCertificate(hostname: string): Promise<CertificateInfo> {
		return new Promise(resolve => {
			const options = {
				hostname,
				port: 443,
				method: 'GET',
				rejectUnauthorized: false,
			}

			const req = https.request(options, res => {
				const socket = res.socket as tls.TLSSocket
				const cert = socket.getPeerCertificate()

				if (!cert || Object.keys(cert).length === 0) {
					resolve({
						valid: false,
						validFrom: null,
						validTo: null,
						daysUntilExpiry: null,
						issuer: null,
					})
					return
				}

				const validTo = new Date(cert.valid_to)
				const now = new Date()
				const daysUntilExpiry = Math.floor(
					(validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
				)

				resolve({
					valid: now < validTo,
					validFrom: cert.valid_from,
					validTo: cert.valid_to,
					daysUntilExpiry,
					issuer: cert.issuer?.O || null,
				})
			})

			req.on('error', () => {
				resolve({
					valid: false,
					validFrom: null,
					validTo: null,
					daysUntilExpiry: null,
					issuer: null,
				})
			})

			req.end()
		})
	}
}
