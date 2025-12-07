export type UserRequest = {
    email: string
}

export type UserResponse = {
    accessToken: string;
    refreshToken: string;
}