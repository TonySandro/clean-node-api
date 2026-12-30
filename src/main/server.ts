import { MongoHelper } from "../infra/db/mongodb/helpers/mongo-helper";
import env from "./config/env";

MongoHelper.connect(env.mongoUrl).then(async () => {
    const app = (await import("./config/app")).default
    app.listen(env.port, (error) => {
        // Express 5 passes listen errors to this callback instead of crashing the process
        if (error) throw error
        console.log(`Server running at port ${env.port}`)
    })
}).catch((error) => {
    console.error(error)
    process.exit(1)
})
