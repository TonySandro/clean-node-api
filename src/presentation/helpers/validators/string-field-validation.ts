import { InvalidParamError } from "../../errors";
import { Validation } from "../../protocols/validation";

export class StringFieldValidation implements Validation {
    constructor(private readonly fieldName: string) {
        this.fieldName = fieldName
    }

    validate(input: any): Error {
        if (typeof input[this.fieldName] !== 'string') {
            return new InvalidParamError(this.fieldName)
        }
    }
}
