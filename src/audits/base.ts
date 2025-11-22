import { IAuditModule, AuditConfig, AuditResult } from '../core/types.js'

export abstract class BaseAudit implements IAuditModule {
	abstract name: string
	abstract maxScore: number

	abstract run(config: AuditConfig): Promise<AuditResult>

	protected createResult(
		score: number,
		issues: AuditResult['issues'],
		metadata?: Record<string, unknown>
	): AuditResult {
		const status =
			score === this.maxScore
				? 'pass'
				: score >= this.maxScore * 0.5
				? 'warning'
				: 'fail'

		return {
			name: this.name,
			score,
			maxScore: this.maxScore,
			status,
			issues,
			metadata,
		}
	}
}
