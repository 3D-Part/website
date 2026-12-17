'use client'

import useSettingsApi from '@/redux/api/useSettingsApi'
import React, { useEffect, useRef, useState } from 'react'

const YellowStripe = () => {
    const { settings } = useSettingsApi();
    const [text, setText] = useState('');
    const textRef = useRef<HTMLSpanElement | null>(null);
    const [textWidth, setTextWidth] = useState(0);

    useEffect(() => {
        if (settings?.settings?.banner?.text?.length) {
            setText(settings.settings.banner.text);
        }
    }, [settings]);

    useEffect(() => {
        if (textRef.current) {
            setTextWidth(textRef.current.offsetWidth);
        }
    }, [text]);

    // not sticky: it scrolls away under the (sticky) header

    // adjust scroll speed based on text length
    useEffect(() => {
        if (textWidth > 0) {
            const duration = Math.max(10, textWidth / 50); // speed factor
            document.documentElement.style.setProperty('--marquee-duration', `${duration}s`);
        }
    }, [textWidth]);

    if (!text) return null;

    // the colours the admin picked (Izgled sajta → Gornji baner), else the yellow
    const HEX = /^#[0-9a-f]{6}$/i;
    const background = settings?.settings?.banner?.background;
    const color = settings?.settings?.banner?.color;

    return (
        <div
            className="h-10 lg:h-14 bg-secondary-500 text-black w-full overflow-hidden relative flex items-center"
            style={{
                ...(HEX.test(background || '') ? { background } : {}),
                ...(HEX.test(color || '') ? { color } : {}),
            }}
        >
            <div
                className="flex whitespace-nowrap text-xl w-full font-bold animate-marquee"
                style={
                    {
                        // ✅ safely define CSS variable
                        ['--text-width' as any]: `${textWidth}px`,
                    } as React.CSSProperties
                }
            >
                <span ref={textRef} className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
                <span className="px-8 whitespace-pre">{text}</span>
            </div>
        </div>
    )
}

export default YellowStripe
