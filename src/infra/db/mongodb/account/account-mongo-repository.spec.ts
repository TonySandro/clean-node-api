import { Collection } from 'mongodb'
import { MongoHelper } from '../helpers/mongo-helper'
import { ensureAccountIndexes } from './account-indexes'
import { AccountMongoRepository } from './account-mongo-repository'

let accountCollection: Collection

describe('Account Mongo Repository', () => {
    beforeAll(async () => {
        await MongoHelper.connect(process.env.MONGO_URL)
    })

    afterAll(async () => {
        await MongoHelper.disconnect()
    })

    beforeEach(async () => {
        accountCollection = await MongoHelper.getCollection('accounts')
        await accountCollection.deleteMany({})
    })

    const makeSut = (): AccountMongoRepository => {
        return new AccountMongoRepository()
    }

    test('Should return null on add if the email is already in use', async () => {
        await ensureAccountIndexes()
        const sut = makeSut()
        await sut.add({ name: 'any_name', email: 'any_email@email.com', password: 'any_password' })
        const account = await sut.add({ name: 'other_name', email: 'Any_Email@email.com', password: 'other_password' })

        expect(account).toBeNull()
        expect(await accountCollection.countDocuments()).toBe(1)
    })

    test('Should throw on add if the insert fails for another reason', async () => {
        const sut = makeSut()
        jest.spyOn(MongoHelper, 'getCollection').mockResolvedValueOnce({
            insertOne: async () => { throw new Error('any_error') }
        } as unknown as Collection)
        const promise = sut.add({ name: 'any_name', email: 'any_email@email.com', password: 'any_password' })

        await expect(promise).rejects.toThrow('any_error')
    })

    test('Should ignore the email case on loadByEmail', async () => {
        const sut = makeSut()
        await accountCollection.insertOne({ name: 'any_name', email: 'Any_Email@email.com', password: 'any_password' })
        const account = await sut.loadByEmail('any_email@EMAIL.com')

        expect(account.email).toBe('Any_Email@email.com')
    })

    test('Should prefer the exact email on loadByEmail if old accounts differ only by case', async () => {
        await accountCollection.dropIndexes()
        const sut = makeSut()
        await accountCollection.insertMany([
            { name: 'first_name', email: 'Any_Email@email.com', password: 'any_password' },
            { name: 'second_name', email: 'any_email@email.com', password: 'any_password' }
        ])

        expect((await sut.loadByEmail('any_email@email.com')).name).toBe('second_name')
        expect((await sut.loadByEmail('Any_Email@email.com')).name).toBe('first_name')
    })

    test('Should return an account on success', async () => {
        const sut = makeSut()
        const account = await sut.add({
            name: 'any_name',
            email: 'any_email@email.com',
            password: 'any_password',
        })

        expect(account).toBeTruthy()
        expect(account.id).toBeTruthy()
        expect(account.name).toBe('any_name')
        expect(account.email).toBe('any_email@email.com')
        expect(account.password).toBe('any_password')
    })

    test('Should return an account on loadByEmail success', async () => {
        const sut = makeSut()
        await accountCollection.insertOne({
            name: 'any_name',
            email: 'any_email@email.com',
            password: 'any_password',
        })
        const account = await sut.loadByEmail('any_email@email.com')

        expect(account).toBeTruthy()
        expect(account.id).toBeTruthy()
        expect(account.name).toBe('any_name')
        expect(account.email).toBe('any_email@email.com')
        expect(account.password).toBe('any_password')
    })

    test('Should return null if loadByEmail fails', async () => {
        const sut = makeSut()
        const account = await sut.loadByEmail('any_email@email.com')

        expect(account).toBeFalsy()
    })

    test('Should update the account accessToken on updateAccessToken success', async () => {
        const sut = makeSut()
        const result = await accountCollection.insertOne({
            name: 'any_name',
            email: 'any_email@email.com',
            password: 'any_password',
        })

        await sut.updateAccessToken(result.insertedId.toHexString(), 'any_token')
        const account = await accountCollection.findOne({ _id: result.insertedId })

        expect(account).toBeTruthy()
        expect(account.accessToken).toBe('any_token')
    })
})
