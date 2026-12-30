import { Collection } from 'mongodb'
import { MongoHelper } from '../helpers/mongo-helper'
import { ensureAccountIndexes } from './account-indexes'

let accountCollection: Collection

const makeFakeAccount = (email: string) => ({ name: 'any_name', email, password: 'any_password' })

describe('Account Indexes', () => {
    beforeAll(async () => {
        await MongoHelper.connect(process.env.MONGO_URL)
    })

    afterAll(async () => {
        await MongoHelper.disconnect()
    })

    beforeEach(async () => {
        accountCollection = await MongoHelper.getCollection('accounts')
        await accountCollection.deleteMany({})
        await accountCollection.dropIndexes()
    })

    afterEach(() => {
        jest.restoreAllMocks()
    })

    test('Should reject emails that differ only by case', async () => {
        await ensureAccountIndexes()
        await accountCollection.insertOne(makeFakeAccount('any_email@email.com'))
        const promise = accountCollection.insertOne(makeFakeAccount('ANY_EMAIL@email.com'))

        await expect(promise).rejects.toMatchObject({ code: 11000 })
    })

    test('Should not fail if the index already exists', async () => {
        await ensureAccountIndexes()

        await expect(ensureAccountIndexes()).resolves.toBeUndefined()
    })

    test('Should report existing duplicates without changing data or logging emails', async () => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => { })
        await accountCollection.insertMany([
            makeFakeAccount('any_email@email.com'),
            makeFakeAccount('Any_Email@email.com'),
            makeFakeAccount('other_email@email.com')
        ])

        await expect(ensureAccountIndexes()).resolves.toBeUndefined()

        expect(errorSpy).toHaveBeenCalledTimes(1)
        const message = errorSpy.mock.calls[0].join(' ')
        expect(message).toContain('1 email(s)')
        expect(message.toLowerCase()).not.toContain('any_email')
        expect(await accountCollection.countDocuments()).toBe(3)
    })

    test('Should throw if the index creation fails for another reason', async () => {
        jest.spyOn(MongoHelper, 'getCollection').mockResolvedValueOnce({
            createIndex: async () => { throw new Error('any_error') }
        } as unknown as Collection)

        await expect(ensureAccountIndexes()).rejects.toThrow('any_error')
    })
})
