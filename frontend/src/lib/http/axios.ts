import axios from "axios";

// TODO: move variables to env file

const customFetch = axios.create({
    baseURL: "http://localhost:3000",
    headers: {
        Accept: "application/json"
    }
})

export default customFetch;