import { Command } from 'commander'
import ora from 'ora'
import chalk from 'chalk'
import { AuditOrchestrator } from './audits/orchestrator.js'
import { JSONReporter } from './reporters/json.js'
import { TelegramReporter } from './reporters/telegram.js'
import { UrlValidator } from './utils/validators.js'
import { logger } from './core/logger.js'
import { config } from './core/config.js'

const program = new Command()

program
	.name('audit-magnet')
	.description('Система автоматического аудита веб-сайтов')
	.version('1.0.0')

program
	.argument('<url>', 'URL сайта для аудита')
	.option('-t, --telegram', 'Отправить отчет в Telegram', false)
	.option('--no-json', 'Не создавать JSON отчет')
	.action(async (url: string, options) => {
		const spinner = ora('Инициализация аудита...').start()

		try {
			const normalizedUrl = UrlValidator.normalize(url)
			if (!UrlValidator.isValid(normalizedUrl)) {
				spinner.fail('Предоставлен невалидный URL')
				process.exit(1)
			}

			spinner.text = 'Выполнение проверок...'

			const orchestrator = new AuditOrchestrator()
			const report = await orchestrator.runAll({
				url: normalizedUrl,
				timeout: config.timeout,
				userAgent: config.userAgent,
			})

			spinner.succeed('Аудит завершен!')

			if (options.json !== false) {
				await new JSONReporter().generate(report)
			}

			if (options.telegram) {
				await new TelegramReporter().generate(report)
			}

			console.log('\n' + chalk.bold.underline('Сводка:'))
			console.log(chalk.gray('─'.repeat(50)))
			console.log(`${chalk.bold('URL:')} ${report.url}`)
			console.log(
				`${chalk.bold('Оценка:')} ${getScoreColor(report.overallScore)}${
					report.overallScore
				}/100${chalk.reset()} (${report.grade})`
			)
			console.log(
				`${chalk.bold('Критических проблем:')} ${chalk.red(
					report.summary.critical
				)}`
			)
			console.log(
				`${chalk.bold('Предупреждений:')} ${chalk.yellow(
					report.summary.warnings
				)}`
			)
			console.log(
				`${chalk.bold('Пройдено:')} ${chalk.green(report.summary.passed)}`
			)
		} catch (error) {
			spinner.fail('Аудит завершился с ошибкой')
			logger.error('Критическая ошибка', error as Error)
			process.exit(1)
		}
	})

function getScoreColor(score: number): string {
	if (score >= 80) return chalk.green.bold('')
	if (score >= 60) return chalk.yellow.bold('')
	return chalk.red.bold('')
}

program.parse()
