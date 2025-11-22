export interface AuditConfig {
	url: string
	timeout: number
	userAgent: string
}

export interface AuditResult {
	name: string
	score: number
	maxScore: number
	status: 'pass' | 'warning' | 'fail'
	issues: Issue[]
	metadata?: Record<string, unknown>
}

export interface Issue {
	severity: 'critical' | 'warning' | 'info'
	message: string
	recommendation?: string
}

export interface FullAuditReport {
	url: string
	timestamp: string
	overallScore: number
	grade: string
	audits: AuditResult[]
	summary: {
		critical: number
		warnings: number
		passed: number
	}
}

export interface IAuditModule {
	name: string
	maxScore: number
	run(config: AuditConfig): Promise<AuditResult>
}

export interface IReporter {
	generate(report: FullAuditReport): Promise<void>
}
