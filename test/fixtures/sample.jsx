import React from "react";

function Item ({ title, count = 0 }) {
    const tags = ["a", "b"];
    return (
        <li className="item" data-count={count}>
            <strong>{title}</strong>
            <span>{count + 1} 条</span>
            {tags.map((tag) => <em key={tag}>{tag}</em>)}
        </li>
    );
}

export default function List () {
    return (
        <>
            <Item title="one" count={1} />
            <Item title="two" />
            {/* 空列表 */}
        </>
    );
}
