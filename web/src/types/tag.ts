interface CreateTagRequest{
    name: string,
    color?: string | null
}

interface UpdateTagRequest{
    name?: string | null,
    color?: string | null
}

interface TagResponse{
    id: number,
    name: string,
    color: string
}

type Tag = {
    id?: number,   // set when the tag comes from the API (needed for tag actions on a card)
    name: string,
    color: string
}


export type {
    CreateTagRequest,
    UpdateTagRequest,
    TagResponse,
    Tag
}