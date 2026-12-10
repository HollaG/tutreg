import { ComboboxItem, ComboboxItemGroup, Loader, MultiSelect, Select, Stack, Text } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import React, { useEffect, useRef, useState } from "react";
import { sendPOST } from "../../lib/fetcher";
import { ERROR_TOAST_OPTIONS, useToast } from "../../lib/toasts.utils";
import { ModulesResponseData } from "../../types/api";
import { ModuleCondensed } from "../../types/modules";
import { Option } from "../../types/types";

const ay = process.env.NEXT_PUBLIC_AY;

// Options come from the server already matched, so skip Mantine's client-side filtering.
const passthroughFilter = ({ options }: { options: any[] }) => options;

/** Groups "CS1101S: Tutorial" style options by module code. */
const groupByModuleCode = (options: Option[]): ComboboxItemGroup<ComboboxItem>[] => {
    const groups: ComboboxItemGroup<ComboboxItem>[] = [];
    for (const option of options) {
        const moduleCode = option.label.split(":")[0];
        const group = groups.find((g) => g.group === moduleCode);
        if (group) group.items.push(option);
        else groups.push({ group: moduleCode, items: [option] });
    }
    return groups;
};

const ModuleSelect: React.FC<{
    onSelect?: (option: Option[]) => void;
    isMulti?: boolean;
    hideNonBiddable?: boolean; // hides modules that are not biddable
    additionalFilter?: (option: Option) => boolean;
}> = ({ onSelect, isMulti = true, hideNonBiddable = true, additionalFilter }) => {
    const toast = useToast();

    // fetch the list of modules from nusmods
    const [moduleList, setModuleList] = useState<ModuleCondensed[]>();
    useEffect(() => {
        fetch(`https://api.nusmods.com/v2/${ay || "2022-2023"}/moduleList.json`)
            .then((res) => res.json())
            .then((data) => setModuleList(data));
    }, []);

    const [search, setSearch] = useState("");
    const [debouncedSearch] = useDebouncedValue(search, 250);
    const [options, setOptions] = useState<Option[]>([]);
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState<string[]>([]);
    const latestRequest = useRef(0);

    useEffect(() => {
        const sanitizedValue = debouncedSearch.trim().toUpperCase();
        if (!moduleList || sanitizedValue.length < 3 || sanitizedValue.length > 8) {
            setOptions([]);
            return;
        }

        const matchedModules = moduleList.filter((module) =>
            module.moduleCode.includes(sanitizedValue)
        );
        if (!matchedModules.length) {
            setOptions([]);
            return;
        }

        // Request from internal database; ignore responses for outdated searches
        const requestId = ++latestRequest.current;
        setLoading(true);
        sendPOST(`/api/modules`, {
            modules: matchedModules,
            hideNonBiddable,
        })
            .then((result: ModulesResponseData) => {
                if (requestId !== latestRequest.current) return;
                if (!result.success || !result.data) {
                    toast({
                        title: "Error",
                        description: result?.error?.toString(),
                        ...ERROR_TOAST_OPTIONS,
                    });
                    return;
                }

                let newOptions = Object.keys(result.data).map((key) => ({
                    value: key,
                    label: key,
                }));
                if (additionalFilter) newOptions = newOptions.filter(additionalFilter);
                setOptions(newOptions);
            })
            .finally(() => {
                if (requestId === latestRequest.current) setLoading(false);
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch, moduleList, hideNonBiddable]);

    // Keep selected values in the option list so their labels stay resolvable
    const selectedOptions = selected
        .filter((value) => !options.some((o) => o.value === value))
        .map((value) => ({ value, label: value }));
    const data = groupByModuleCode([...selectedOptions, ...options]);

    const emit = (values: string[]) => {
        setSelected(values);
        onSelect?.(values.map((value) => ({ value, label: value })));
    };

    const description = (
        <Stack gap={0} component="span">
            <Text component="span" fz="xs">
                Search for a course (min. 3 chars)
            </Text>
            {!hideNonBiddable && (
                <Text component="span" fz="xs">
                    Courses unavailable for bidding in tutorial rounds are not shown.
                </Text>
            )}
        </Stack>
    );

    const common = {
        placeholder: "Search...",
        data,
        searchable: true,
        searchValue: search,
        onSearchChange: setSearch,
        filter: passthroughFilter,
        nothingFoundMessage: search.trim().length >= 3 && !loading ? "No courses found" : undefined,
        rightSection: loading ? <Loader size="xs" /> : undefined,
        description,
        inputWrapperOrder: ["label", "input", "description", "error"] as (
            | "label"
            | "input"
            | "description"
            | "error"
        )[],
        comboboxProps: { withinPortal: true },
    };

    return isMulti ? (
        <MultiSelect {...common} value={selected} onChange={emit} hidePickedOptions />
    ) : (
        <Select
            {...common}
            value={selected[0] ?? null}
            onChange={(value) => emit(value ? [value] : [])}
            clearable
        />
    );
};

export default React.memo(ModuleSelect);
