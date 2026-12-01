// 单行注释
/* 块注释 */
import type { User } from "./types";

export interface Config<T extends object = object> {
    readonly name: string;
    version?: number;
    extra: Record<string, unknown> | null;
}

type Pair<T> = [T, T];

export async function load (id: number): Promise<User | undefined> {
    const url: string = `/api/users/${id}`;
    const res = await fetch(url);
    const data = (await res.json()) as unknown as User;
    const flags: boolean[] = [true, false];
    return data ?? undefined;
}

enum Mode {
    Simple = "simple",
    Strict = "strict"
}
