import React from "react";
import type { ReactNode } from "react";

interface Props {
    title: string;
    count?: number;
    children?: ReactNode;
}

export function Card ({ title, count = 0, children }: Props) {
    const items: string[] = ["a", "b"];
    const active = count > 0 && count < 10;
    return (
        <section className={active ? "card active" : "card"}>
            <h2>{title}</h2>
            <p>共 {count} 项，{items.length} 组</p>
            {children}
            {/* 泛型箭头函数不应被当成标签 */}
            {items.map((item) => <span key={item}>{item}</span>)}
        </section>
    );
}

const identity = <T,>(value: T): T => value;
const isSmall = count < 10;
