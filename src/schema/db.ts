import { users, posts } from './builder'

export const db = {
  users,
  posts,
  insertUser(data: { id: string; name: string; email: string }) {
    return users.insert(data)
  },
  insertPost(data: { id: string; title: string; body: string }) {
    return posts.insert(data)
  },
}
