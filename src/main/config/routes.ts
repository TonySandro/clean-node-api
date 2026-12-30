import { Express, Router } from 'express'
import fg from 'fast-glob'
import { resolve } from 'path'

export default (app: Express): void => {
    const router = Router()
    app.use('/api', router)
    // Resolved from this file, so it finds src/**/*.ts in dev/tests and dist/**/*.js in production.
    // The name must end in "routes.ts|js", which leaves out .test, .spec, .d.ts and .map files.
    const cwd = resolve(__dirname, '../routes')
    const files = fg.sync('*routes.{ts,js}', { cwd, absolute: true })
    if (files.length === 0) {
        throw new Error(`No route files found in ${cwd}`)
    }
    // Synchronous on purpose: a broken route file must stop the startup.
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- import() is asynchronous
    files.forEach(file => require(file).default(router))
}
