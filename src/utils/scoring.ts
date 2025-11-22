import { AuditResult, FullAuditReport } from '../core/types.js'

export class ScoringCalculator {
	static calculateOverallScore(audits: AuditResult[]): number {
		const totalScore = audits.reduce((sum, audit) => sum + audit.score, 0)
		const totalMaxScore = audits.reduce((sum, audit) => sum + audit.maxScore, 0)
		return Math.round((totalScore / totalMaxScore) * 100)
	}

	static getGrade(score: number): string {
		if (score >= 90) return 'A'
		if (score >= 80) return 'B'
		if (score >= 70) return 'C'
		if (score >= 60) return 'D'
		return 'F'
	}

	static countIssues(report: FullAuditReport) {
		const critical = report.audits.reduce(
			(sum, audit) =>
				sum + audit.issues.filter(i => i.severity === 'critical').length,
			0
		)
		const warnings = report.audits.reduce(
			(sum, audit) =>
				sum + audit.issues.filter(i => i.severity === 'warning').length,
			0
		)
		const passed = report.audits.filter(a => a.status === 'pass').length

		return { critical, warnings, passed }
	}
}
