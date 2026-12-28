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
    name: string,
    color: string
}


export type {
    CreateTagRequest,
    UpdateTagRequest,
    TagResponse,
    Tag
}