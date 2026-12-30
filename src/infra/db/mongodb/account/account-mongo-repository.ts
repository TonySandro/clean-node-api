import { ObjectId } from "mongodb";
import { loadAccountByEmailRepository } from "../../../../data/protocols/db/account/load-account-by-email-repository";
import { UpdateAccessTokenRepository } from "../../../../data/protocols/db/account/update-access-token-repository";
import { AddAccountRepository } from "../../../../data/protocols/db/account/add-account-repository";
import { AccountModel } from "../../../../domain/models/account";
import { AddAccountModel } from "../../../../domain/usecases/add-account";
import { MongoHelper } from "../helpers/mongo-helper";
import { emailCollation, isDuplicateKeyError } from "./account-indexes";

export class AccountMongoRepository implements AddAccountRepository, loadAccountByEmailRepository, UpdateAccessTokenRepository {
    async add(account: AddAccountModel): Promise<AccountModel> {
        const accountCollection = await MongoHelper.getCollection('accounts')
        try {
            const result = await accountCollection.insertOne(account)
            const accountData = await accountCollection.findOne({ _id: result.insertedId })
            return MongoHelper.map(accountData);
        } catch (error) {
            // A concurrent signup took the email after the use case checked it
            if (isDuplicateKeyError(error) && error.keyPattern?.email) {
                return null
            }
            throw error
        }
    }

    async loadByEmail(email: string): Promise<AccountModel> {
        const accountCollection = await MongoHelper.getCollection('accounts')
        const accounts = await accountCollection.find({ email }, { collation: emailCollation }).toArray()
        // Accounts older than the unique index may differ only by case: each keeps its own login
        const account = accounts.find(account => account.email === email) ?? accounts[0] ?? null
        return account && MongoHelper.map(account);
    }

    async updateAccessToken(id: string, token: string): Promise<void> {
        const accountCollection = await MongoHelper.getCollection('accounts')
        await accountCollection.updateOne(
            {
                _id: new ObjectId(id)
            }, {
            $set: {
                accessToken: token
            }
        })
    }

}