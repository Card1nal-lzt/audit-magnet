import chalk from 'chalk'

export class Logger {
	private static instance: Logger
	private prefix = '[AuditMagnet]'

	private constructor() {}

	static getInstance(): Logger {
		if (!Logger.instance) {
			Logger.instance = new Logger()
		}
		return Logger.instance
	}

	info(message: string): void {
		console.log(chalk.blue(this.prefix), message)
	}

	success(message: string): void {
		console.log(chalk.green(this.prefix), chalk.green(message))
	}

	warning(message: string): void {
		console.log(chalk.yellow(this.prefix), chalk.yellow(message))
	}

	error(message: string, error?: Error): void {
		console.log(chalk.red(this.prefix), chalk.red(message))
		if (error) {
			console.log(chalk.gray(error.stack))
		}
	}

	audit(name: string, score: number, maxScore: number): void {
		const percentage = (score / maxScore) * 100
		const color =
			percentage >= 80
				? chalk.green
				: percentage >= 50
				? chalk.yellow
				: chalk.red
		console.log(
			chalk.blue(this.prefix),
			chalk.bold(name),
			color(`${score}/${maxScore} (${percentage.toFixed(0)}%)`)
		)
	}
}

export const logger = Logger.getInstance()
