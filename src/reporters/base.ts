import { FullAuditReport, IReporter } from '../core/types.js'

export abstract class BaseReporter implements IReporter {
	abstract generate(report: FullAuditReport): Promise<void>
}
