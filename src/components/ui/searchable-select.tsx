"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Check, ChevronsUpDown, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  keywords?: string[];
}

interface SearchableSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  allowCustom?: boolean;
  customLabelPrefix?: string;
  searchable?: boolean;
  disabled?: boolean;
  leadingIcon?: React.ReactNode;
  className?: string;
  triggerClassName?: string;
  popoverMinWidth?: number;
}

export function SearchableSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = "Pilih opsi...",
  searchPlaceholder = "Cari...",
  emptyText = "Data tidak ditemukan.",
  allowCustom = false,
  customLabelPrefix = "Gunakan",
  searchable = true,
  disabled = false,
  leadingIcon,
  className,
  triggerClassName,
  popoverMinWidth,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const popoverRef = React.useRef<HTMLDivElement | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const listboxId = React.useId();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();

  const filteredOptions = React.useMemo(() => {
    if (!searchable || !normalizedQuery) return options;
    return options.filter((opt) => {
      const inLabel = opt.label.toLowerCase().includes(normalizedQuery);
      const inDesc = opt.description?.toLowerCase().includes(normalizedQuery);
      const inKeywords = opt.keywords?.some((kw) =>
        kw.toLowerCase().includes(normalizedQuery)
      );
      return inLabel || inDesc || inKeywords;
    });
  }, [options, normalizedQuery, searchable]);

  const hasExactMatch = React.useMemo(() => {
    if (!normalizedQuery) return true;
    return options.some(
      (opt) =>
        opt.label.toLowerCase() === normalizedQuery ||
        opt.value.toLowerCase() === normalizedQuery
    );
  }, [options, normalizedQuery]);

  const showCustomOption =
    allowCustom && trimmedQuery.length >= 2 && !hasExactMatch;

  const totalItems = filteredOptions.length + (showCustomOption ? 1 : 0);

  const selectedOption = React.useMemo(
    () =>
      options.find(
        (opt) =>
          opt.value === value ||
          (value !== "" && opt.label.toLowerCase() === value.trim().toLowerCase())
      ),
    [options, value]
  );

  // Position portal popover relative to trigger using GSAP (zero inline style={{}})
  const positionPopover = React.useCallback(
    (animate: boolean) => {
      const trigger = triggerRef.current;
      const popover = popoverRef.current;
      if (!trigger || !popover) return;

      const rect = trigger.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = 10;
      const gap = 6;

      const desiredW = Math.min(
        vw - margin * 2,
        Math.max(rect.width, popoverMinWidth || 220)
      );

      let left = rect.left;
      if (left + desiredW > vw - margin) {
        left = Math.max(margin, rect.right - desiredW);
      }
      left = Math.max(margin, left);

      // Estimate or measure popover height to flip upward if needed
      const popHeight = popover.offsetHeight || 270;
      const spaceBelow = vh - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const openAbove = spaceBelow < Math.min(popHeight, 250) && spaceAbove > spaceBelow;

      let top = openAbove
        ? Math.max(margin, rect.top - popHeight - gap)
        : Math.min(vh - Math.min(popHeight, 260) - margin, rect.bottom + gap);
      top = Math.max(margin, top);

      gsap.set(popover, {
        left,
        top,
        width: desiredW,
      });

      if (animate) {
        const reduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        if (!reduced) {
          gsap.fromTo(
            popover,
            {
              opacity: 0,
              y: openAbove ? 4 : -4,
              scale: 0.98,
            },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.14,
              ease: "power2.out",
              clearProps: "transform",
            }
          );
        }
      }
    },
    [popoverMinWidth]
  );

  // Focus search input & position popover when opened
  React.useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }

    const activeIdx = options.findIndex((o) => o.value === value);
    setHighlightedIndex(activeIdx >= 0 ? activeIdx : 0);

    const raf = requestAnimationFrame(() => {
      positionPopover(true);
      if (searchable) {
        searchInputRef.current?.focus();
      }
    });

    const handleReposition = () => positionPopover(false);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, positionPopover, searchable, options, value]);

  // Reposition subtly when filtered list height changes (e.g. flipped upward)
  React.useEffect(() => {
    if (!open) return;
    setHighlightedIndex(0);
    const raf = requestAnimationFrame(() => positionPopover(false));
    return () => cancelAnimationFrame(raf);
  }, [normalizedQuery, open, positionPopover]);

  // Close on outside click (checking both trigger container & portal popover)
  React.useEffect(() => {
    if (!open) return;
    function handleMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      const inTrigger = containerRef.current?.contains(target);
      const inPopover = popoverRef.current?.contains(target);
      if (!inTrigger && !inPopover) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [open]);

  // Keep highlighted option scrolled into view
  React.useEffect(() => {
    if (!open || !listRef.current) return;
    const item = listRef.current.querySelector<HTMLElement>(
      `[data-option-index="${highlightedIndex}"]`
    );
    item?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  function handleSelect(nextValue: string) {
    onChange(nextValue);
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  }

  function handleKeyNavigation(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (totalItems > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalItems);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (totalItems > 0) {
        setHighlightedIndex((prev) => (prev - 1 + totalItems) % totalItems);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex < filteredOptions.length) {
        handleSelect(filteredOptions[highlightedIndex].value);
      } else if (showCustomOption) {
        handleSelect(trimmedQuery);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  const displayLabel = selectedOption ? selectedOption.label : value;

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      {/* Trigger Button (shadcn Combobox Trigger) */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
          } else if (open && !searchable) {
            handleKeyNavigation(e);
          }
        }}
        className={cn(
          "flex h-[42px] w-full items-center justify-between gap-2 rounded-[8px] border border-slate-200 bg-white px-3.5 text-left text-[13.5px] transition-colors",
          "hover:bg-slate-50/70 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800/70",
          open && "border-[#1557b0] ring-2 ring-[#1557b0]/20",
          triggerClassName
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          {leadingIcon && <span className="shrink-0">{leadingIcon}</span>}
          <span
            className={cn(
              "truncate",
              displayLabel
                ? "text-[#142b45] dark:text-white"
                : "text-slate-400 dark:text-slate-500"
            )}
          >
            {displayLabel || placeholder}
          </span>
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {/* Portal Popover Command Menu (shadcn Popover + Command style) */}
      {open &&
        mounted &&
        createPortal(
          <div
            ref={popoverRef}
            className={cn(
              "fixed left-0 top-0 z-[100] overflow-hidden rounded-[8px] border border-slate-200 bg-popover text-popover-foreground shadow-lg ring-1 ring-slate-950/5",
              "dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10"
            )}
          >
            {searchable && (
              <div className="flex items-center border-b border-slate-200 px-3 dark:border-slate-800">
                <Search className="mr-2 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyNavigation}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="flex h-9 w-full bg-transparent text-[12.5px] text-[#142b45] placeholder:text-slate-400 focus:outline-none dark:text-white"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Hapus pencarian"
                    className="ml-1 rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <div
              ref={listRef}
              id={listboxId}
              role="listbox"
              className="max-h-[220px] overflow-y-auto p-1"
            >
              {filteredOptions.length === 0 && !showCustomOption ? (
                <div className="py-5 text-center text-[12px] text-slate-500 dark:text-slate-400">
                  {emptyText}
                </div>
              ) : (
                <>
                  {filteredOptions.map((opt, idx) => {
                    const isSelected =
                      opt.value === value ||
                      (value !== "" &&
                        opt.label.toLowerCase() === value.trim().toLowerCase());
                    const isHighlighted = idx === highlightedIndex;

                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-option-index={idx}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => handleSelect(opt.value)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[12.5px] transition-colors",
                          isHighlighted
                            ? "bg-slate-100 text-[#142b45] dark:bg-slate-800 dark:text-white"
                            : "text-slate-700 dark:text-slate-200"
                        )}
                      >
                        <Check
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 text-[#1557b0] dark:text-blue-400",
                            isSelected ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {opt.label}
                          </span>
                          {opt.description &&
                            opt.description.toLowerCase() !==
                              opt.label.toLowerCase() && (
                              <span className="block truncate text-[11px] text-slate-400 dark:text-slate-500">
                                {opt.description}
                              </span>
                            )}
                        </span>
                      </button>
                    );
                  })}

                  {showCustomOption && (
                    <div
                      className={cn(
                        filteredOptions.length > 0 &&
                          "mt-1 border-t border-slate-100 pt-1 dark:border-slate-800"
                      )}
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        data-option-index={filteredOptions.length}
                        onMouseEnter={() =>
                          setHighlightedIndex(filteredOptions.length)
                        }
                        onClick={() => handleSelect(trimmedQuery)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[12.5px] transition-colors",
                          highlightedIndex === filteredOptions.length
                            ? "bg-slate-100 text-[#142b45] dark:bg-slate-800 dark:text-white"
                            : "text-slate-700 dark:text-slate-200"
                        )}
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0 text-[#087f80] dark:text-teal-400" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {customLabelPrefix} &ldquo;{trimmedQuery}&rdquo;
                          </span>
                          <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                            OPD belum ada di daftar
                          </span>
                        </span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
