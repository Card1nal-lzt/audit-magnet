import { AuditConfig, IAuditModule, FullAuditReport } from '../core/types.js'
import { ScoringCalculator } from '../utils/scoring.js'
import { logger } from '../core/logger.js'
import { AvailabilityAudit } from './availability.js'
import { SSLAudit } from './ssl.js'
import { SEOAudit } from './seo.js'
import { PageSpeedAudit } from './pagespeed.js'
import { MobileAudit } from './mobile.js'
import { LinksAudit } from './links.js'

export class AuditOrchestrator {
	private modules: IAuditModule[]

	constructor() {
		this.modules = [
			new AvailabilityAudit(),
			new SSLAudit(),
			new SEOAudit(),
			new PageSpeedAudit(),
			new MobileAudit(),
			new LinksAudit(),
		]
	}

	async runAll(config: AuditConfig): Promise<FullAuditReport> {
		logger.info(`Запуск аудита для ${config.url}`)

		const results = []

		for (const module of this.modules) {
			logger.info(`Выполняется: ${module.name}...`)

			try {
				const result = await module.run(config)
				results.push(result)
				logger.audit(module.name, result.score, result.maxScore)
			} catch (error) {
				logger.error(`${module.name} завершился с ошибкой`, error as Error)
				results.push({
					name: module.name,
					score: 0,
					maxScore: module.maxScore,
					status: 'fail' as const,
					issues: [
						{
							severity: 'critical' as const,
							message: `Критическая ошибка аудита: ${
								error instanceof Error ? error.message : 'Неизвестная ошибка'
							}`,
						},
					],
				})
			}
		}

		const overallScore = ScoringCalculator.calculateOverallScore(results)
		const grade = ScoringCalculator.getGrade(overallScore)

		const report: FullAuditReport = {
			url: config.url,
			timestamp: new Date().toISOString(),
			overallScore,
			grade,
			audits: results,
			summary: ScoringCalculator.countIssues({
				audits: results,
			} as FullAuditReport),
		}

		logger.success(
			`\nАудит завершен! Общая оценка: ${overallScore}/100 (${grade})`
		)

		return report
	}

	addModule(module: IAuditModule): void {
		this.modules.push(module)
	}

	getModules(): IAuditModule[] {
		return [...this.modules]
	}
}
