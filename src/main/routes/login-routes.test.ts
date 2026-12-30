import { hash } from "bcrypt";
import { Collection } from "mongodb";
import request from "supertest";
import { MongoHelper } from "../../infra/db/mongodb/helpers/mongo-helper";
import { ensureAccountIndexes } from "../../infra/db/mongodb/account/account-indexes";
import app from "../config/app";

let accountCollection: Collection

const makeSignUpBody = (override: object = {}): object => ({
    name: "Tony",
    email: "tony@email.com",
    password: "123",
    passwordConfirmation: "123",
    ...override,
});

describe("Login Routes", () => {
    beforeAll(async () => {
        await MongoHelper.connect(process.env.MONGO_URL);
        await ensureAccountIndexes();
    });

    afterAll(async () => {
        await MongoHelper.disconnect();
    });

    beforeEach(async () => {
        accountCollection = await MongoHelper.getCollection("accounts");
        await accountCollection.deleteMany({});
    });

    describe("POST /signup", () => {
        test("Should return 200 on signup", async () => {
            await request(app)
                .post("/api/signup")
                .send({
                    name: "Tony",
                    email: "tony@email.com",
                    password: "123",
                    passwordConfirmation: "123",
                })
                .expect(200);
        });

        test("Should return 400 on signup without a body", async () => {
            await request(app).post("/api/signup").expect(400);
        });

        test("Should return 403 on signup if the email is already in use", async () => {
            await request(app).post("/api/signup").send(makeSignUpBody()).expect(200);
            await request(app).post("/api/signup").send(makeSignUpBody()).expect(403);
            await request(app).post("/api/signup").send(makeSignUpBody({ email: "TONY@Email.com" })).expect(403);

            expect(await accountCollection.countDocuments()).toBe(1);
        });

        test("Should accept only one of many concurrent signups with the same email", async () => {
            const emails = ["tony@email.com", "Tony@email.com", "tony@email.com", "TONY@email.com"];
            const responses = await Promise.all(
                emails.map(email => request(app).post("/api/signup").send(makeSignUpBody({ email })))
            );

            expect(responses.map(response => response.status).sort()).toEqual([200, 403, 403, 403]);
            expect(responses.find(response => response.status === 200).body.accessToken).toBeTruthy();
            expect(await accountCollection.countDocuments()).toBe(1);
        });

        test.each([
            ["name", { name: { first: "Tony" } }],
            ["email", { email: 123 }],
            ["email", { email: { $ne: null } }],
            ["password", { password: 123, passwordConfirmation: 123 }],
        ])("Should return 400 on signup if %s is not a string", async (field, override) => {
            const response = await request(app).post("/api/signup").send(makeSignUpBody(override)).expect(400);

            expect(response.body.error).toContain(field);
            expect(await accountCollection.countDocuments()).toBe(0);
        });
    })

    describe("POST /login", () => {
        test("Should ignore the email case on login", async () => {
            await request(app).post("/api/signup").send(makeSignUpBody({ email: "Tony@email.com" })).expect(200);

            await request(app)
                .post("/api/login")
                .send({ email: "tony@EMAIL.com", password: "123" })
                .expect(200);
        });

        test.each([
            ["email", { email: 123, password: "123" }],
            ["password", { email: "tony@email.com", password: 123 }],
        ])("Should return 400 on login if %s is not a string", async (field, body) => {
            // The account must exist, otherwise the password is never compared
            await request(app).post("/api/signup").send(makeSignUpBody()).expect(200);
            const response = await request(app).post("/api/login").send(body).expect(400);

            expect(response.body.error).toContain(field);
        });

        test("Should return 200 on login", async () => {
            const password = await hash('123', 12)
            await accountCollection.insertOne({
                name: "Tony",
                email: "tony@email.com",
                password
            })

            await request(app)
                .post("/api/login")
                .send({
                    email: "tony@email.com",
                    password: "123",
                })
                .expect(200);
        });

        test("Should return 401 on login", async () => {
            await request(app)
                .post("/api/login")
                .send({
                    email: "tony@email.com",
                    password: "123",
                })
                .expect(401);
        });

        test("Should return 400 on login without a body", async () => {
            await request(app).post("/api/login").expect(400);
        });
    })
});