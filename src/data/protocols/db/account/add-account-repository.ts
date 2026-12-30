import { AddAccountModel } from "../../../../domain/usecases/add-account";
import { AccountModel } from "../../../../domain/models/account";

export interface AddAccountRepository {
    /** Resolves to null when the email is already in use. */
    add(account: AddAccountModel): Promise<AccountModel>

}