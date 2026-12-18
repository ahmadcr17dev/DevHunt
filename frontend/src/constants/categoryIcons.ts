import { createElement, type ComponentProps } from "react";
import type { IconType } from "react-icons";
import {
    FiActivity,
    FiBarChart2,
    FiCheckSquare,
    FiClipboard,
    FiCloud,
    FiCode,
    FiCpu,
    FiDatabase,
    FiLayers,
    FiLayout,
    FiPenTool,
    FiPlay,
    FiServer,
    FiShield,
    FiSmartphone,
    FiWifi,
} from "react-icons/fi";
import type { Category } from "./job";

export const CATEGORY_ICONS: Record<Category, IconType> = {
    "Frontend Development": FiLayout,
    "Backend Development": FiServer,
    "Full Stack Development": FiLayers,
    "Mobile App Development": FiSmartphone,
    "DevOps & Cloud": FiCloud,
    "Data Science & AI": FiActivity,
    "Data Engineering & Analytics": FiBarChart2,
    Cybersecurity: FiShield,
    "QA & Testing": FiCheckSquare,
    "UI/UX Design": FiPenTool,
    "Game Development": FiPlay,
    "Embedded Systems & IoT": FiCpu,
    "Database Administration": FiDatabase,
    "Networking & IT Support": FiWifi,
    "IT Project Management": FiClipboard,
};

type CategoryIconProps = ComponentProps<IconType> & {
    category?: string;
};

/** Icon component for any category string, including ones saved before the IT-only list. */
export const CategoryIcon = ({ category, ...props }: CategoryIconProps) => {
    const Icon = (category && CATEGORY_ICONS[category as Category]) || FiCode;
    return createElement(Icon, props);
};
