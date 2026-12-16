interface CreateCommentRequest{
    text: string
}

interface UpdateCommentRequest{
    text: string
}

interface CommentResponse{
    id: number,
    text: string,
    createdAt: string,
    taskId: number,
    authorId: number
}

export type {
    CreateCommentRequest,
    UpdateCommentRequest,
    CommentResponse
}