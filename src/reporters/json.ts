import { BaseReporter } from './base.js'
import { FullAuditReport } from '../core/types.js'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { config } from '../core/config.js'
import { UrlValidator } from '../utils/validators.js'
import { logger } from '../core/logger.js'

export class JSONReporter extends BaseReporter {
	async generate(report: FullAuditReport): Promise<void> {
		const domain = UrlValidator.getDomain(report.url)
		const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
		const filename = `${domain}_${timestamp}.json`

		const reportsDir = config.reports.directory
		await mkdir(reportsDir, { recursive: true })

		const filepath = join(reportsDir, filename)
		await writeFile(filepath, JSON.stringify(report, null, 2), 'utf-8')

		logger.success(`JSON отчет сохранен: ${filepath}`)
	}
}
