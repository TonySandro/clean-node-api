import { InvalidParamError } from "../../errors"
import { StringFieldValidation } from "./string-field-validation"

const makeSut = (): StringFieldValidation => {
    return new StringFieldValidation('field')
}

describe('StringField Validation', () => {
    test.each([
        ['a number', 123],
        ['a boolean', true],
        ['an object', { $ne: null }],
        ['an array', ['any_value']]
    ])('Should return an InvalidParamError if the field is %s', (_type, value) => {
        const sut = makeSut()
        const error = sut.validate({ field: value })

        expect(error).toEqual(new InvalidParamError('field'))
    })

    test('Should not return if validation succeeds', () => {
        const sut = makeSut()
        const error = sut.validate({ field: 'any_value' })

        expect(error).toBeFalsy()
    })
})
