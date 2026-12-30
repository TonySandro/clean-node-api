import { AddAccount, AddAccountModel, Hasher, AccountModel, AddAccountRepository, loadAccountByEmailRepository } from "./db-add-account-protocols"

export class DbAddAccount implements AddAccount {
    constructor(
        private readonly hasher: Hasher,
        private readonly addAccountRepository: AddAccountRepository,
        private readonly loadAccountByEmailRepository: loadAccountByEmailRepository
    ) {
        this.hasher = hasher
        this.addAccountRepository = addAccountRepository
        this.loadAccountByEmailRepository = loadAccountByEmailRepository
    }

    async add(accountData: AddAccountModel): Promise<AccountModel> {
        const existingAccount = await this.loadAccountByEmailRepository.loadByEmail(accountData.email)
        if (existingAccount) {
            return null
        }

        const hashedPassword = await this.hasher.hash(accountData.password)
        const account = await this.addAccountRepository.add(Object.assign({}, accountData, { password: hashedPassword }))

        return account
    }
}