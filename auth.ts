import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import postgres from 'postgres';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

interface DbUser {
    id: string;
    name: string;
    email: string;
    password: string;
}

export const createUser = async (
    name: string,
    email: string,
    plainPassword: string,
): Promise<DbUser> => {
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    try {
        const user = await sql<DbUser[]>`
            INSERT INTO users (name, email, password)
            VALUES (${name}, ${email}, ${hashedPassword})
            RETURNING *;
            `;
        return user[0];
    } catch (error) {
        console.error('Failed to create user:', error);
        throw new Error('Failed to create user.');
    }
};

export const getUser = async (email: string): Promise<DbUser | undefined> => {
    try {
        const user = await sql<
            DbUser[]
        >`SELECT * FROM users WHERE email=${email}`;
        return user[0];
    } catch (error) {
        console.error('Failed to fetch user.', error);
        throw new Error('Failed to fetch user.');
    }
};

export const { auth, signIn, signOut } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({
                        email: z.email(),
                        password: z.string().min(8),
                    })
                    .safeParse(credentials);

                if (parsedCredentials.success) {
                    const { email, password } = parsedCredentials.data;
                    const user = await getUser(email);
                    if (!user) return null;
                    const passwordMatch = await bcrypt.compare(
                        password,
                        user.password,
                    );
                    if (passwordMatch) return user;
                }
                console.log('Invalid credentials');
                return null;
            },
        }),
    ],
});
