import { CollationOptions, MongoServerError } from "mongodb";
import { MongoHelper } from "../helpers/mongo-helper";

// Emails keep the case they were typed in and are compared ignoring it (strength 2).
// Lookups must use the same collation as the index, or they miss accounts and skip the index.
export const emailCollation: CollationOptions = { locale: 'en', strength: 2 }

export const isDuplicateKeyError = (error: unknown): error is MongoServerError => {
    return error instanceof MongoServerError && error.code === 11000
}

export const ensureAccountIndexes = async (): Promise<void> => {
    const accountCollection = await MongoHelper.getCollection('accounts')
    try {
        await accountCollection.createIndex({ email: 1 }, { unique: true, collation: emailCollation })
    } catch (error) {
        if (!isDuplicateKeyError(error)) {
            throw error
        }
        // Accounts created before this rule may repeat an email. Choosing which one to keep is not
        // up to the server, so it starts without the index, which only leaves concurrent signups exposed.
        const [duplicates] = await accountCollection.aggregate([
            { $group: { _id: '$email', count: { $sum: 1 } } },
            { $match: { count: { $gt: 1 } } },
            { $count: 'total' }
        ], { collation: emailCollation }).toArray()
        console.error(
            `The unique index on accounts.email was NOT created: ${duplicates?.total ?? 0} email(s) belong to more than one account (ignoring case).`,
            'Concurrent signups can still repeat an email. No data was changed.',
            'Resolve the repeated accounts and restart the server to create the index.'
        )
    }
}
