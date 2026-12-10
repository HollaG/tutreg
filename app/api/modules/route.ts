import { NextResponse } from "next/server";
import executeQuery from "../../../lib/db";
import { canBeBidFor, formatWeeks, sortByDay } from "../../../lib/functions";
import { ModuleWithClassDB } from "../../../types/db";
import { Module, ModuleCondensed } from "../../../types/modules";
import { ModuleCodeLessonType } from "../../../types/types";
import type { ModulesResponseData } from "../../../types/api";

const respond = (status: number, body: ModulesResponseData) =>
  NextResponse.json<ModulesResponseData>(body, { status });

export async function POST(req: Request) {
  const body = await req.json();
    const ay = process.env.NEXT_PUBLIC_AY;
    const semester = process.env.NEXT_PUBLIC_SEM;

    {
        const { modules, hideNonBiddable } = body as {
            modules: ModuleCondensed[];
            hideNonBiddable: boolean;
        };

        const moduleCodes = modules.map((module) => module.moduleCode);

        // check if each module is in  our database
        for (const module_ of modules) {
            const moduleCode = module_.moduleCode;
            const moduleExists = await executeQuery({
                query: `SELECT * FROM modulelist LEFT JOIN classlist ON modulelist.moduleCode = classlist.moduleCode WHERE modulelist.moduleCode = ? AND modulelist.lastUpdated > DATE_SUB(NOW(), INTERVAL 10 MINUTE);`,
                values: [module_.moduleCode],
            });

            if (moduleExists.length === 0) {
                console.log(
                    `${moduleCode} expired or doesn't exist, refreshing`
                );
                // const classData = await fetch(
                //     `https://api.nusmods.com/v2/${process.env.NEXT_PUBLIC_AY}/modules/${module.moduleCode}.json`
                // );

                // const classDataJSON = await classData.json();

                // make request to NUSMods for the module data
                const result = await fetch(
                    `https://api.nusmods.com/v2/${ay}/modules/${moduleCode}.json`
                );

                const data: Module = await result.json();

                if (!data) {
                    return respond(400, {
                        success: false,
                        error: "Invalid response from NUSMods",
                    });
                }

                await executeQuery({
                    query: `DELETE FROM modulelist WHERE moduleCode = ?`,
                    values: [moduleCode],
                });

                // insert the module data into the database
                try {
                    await executeQuery({
                        query: `INSERT INTO modulelist SET ?`,
                        values: [
                            {
                                moduleCode,
                                moduleName: data.title,
                            },
                        ],
                    });

                    // insert the class data into the database
                    await executeQuery({
                        query: `DELETE FROM classlist WHERE ay = ? AND moduleCode = ?`,
                        values: [process.env.NEXT_PUBLIC_AY, moduleCode],
                    });

                    const classDataSem1 =
                        data.semesterData[0]?.timetable.map((classItem) => {
                            return [
                                moduleCode,
                                classItem.lessonType,
                                classItem.classNo,
                                classItem.day,
                                classItem.startTime,
                                classItem.endTime,
                                classItem.venue || "No venue",
                                classItem.size,
                                JSON.stringify(formatWeeks(classItem.weeks)),
                                process.env.NEXT_PUBLIC_AY,
                                data.semesterData[0].semester,
                            ];
                        }) || [];
                    const classDataSem2 =
                        data.semesterData[1]?.timetable.map((classItem) => {
                            return [
                                moduleCode,
                                classItem.lessonType,
                                classItem.classNo,
                                classItem.day,
                                classItem.startTime,
                                classItem.endTime,
                                classItem.venue || "No venue",
                                classItem.size,
                                JSON.stringify(formatWeeks(classItem.weeks)),
                                process.env.NEXT_PUBLIC_AY,
                                data.semesterData[1].semester,
                            ];
                        }) || [];
                    const classData = [...classDataSem1, ...classDataSem2];

                    if (classData.length)
                        await executeQuery({
                            query: `INSERT INTO classlist (moduleCode, lessonType, classNo, day, startTime, endTime, venue, size, weeks, ay, semester) VALUES ?`,
                            values: [classData],
                        });
                } catch (e) {
                    console.log(e);
                    console.log(`${moduleCode} already inserted`);
                }
            } else {
                console.log(`${moduleCode} exists`);
            }
        }

        // get the list of modules from the database
        const availableClassList: ModuleWithClassDB[] = await executeQuery({
            query: `SELECT * FROM modulelist LEFT JOIN classlist ON modulelist.moduleCode = classlist.moduleCode WHERE classlist.moduleCode IN (?) AND ay = ? AND semester = ?`,
            values: [
                modules.map((module) => module.moduleCode),
                process.env.NEXT_PUBLIC_AY,
                semester,
            ],
        });

        // Manipulate the availableClassList to the format we want
        const totalModuleCodeLessonTypeMap: ModuleCodeLessonType = {};

        availableClassList.forEach((availableClass) => {
            // Only add non-lectures because you don't bid for lecture slots in tutreg round
            // unless the user wants to see non-biddable classes
            if (
                !hideNonBiddable ||
                canBeBidFor(
                    availableClass.moduleCode,
                    availableClass.lessonType
                )
            ) {
                const moduleCodeLessonType = `${availableClass.moduleCode}: ${availableClass.lessonType}`;
                if (!totalModuleCodeLessonTypeMap[moduleCodeLessonType]) {
                    totalModuleCodeLessonTypeMap[moduleCodeLessonType] = [
                        {
                            classNo: availableClass.classNo,
                            lessonType: availableClass.lessonType,
                            moduleCode: availableClass.moduleCode,
                            moduleName: availableClass.moduleName,
                            size: availableClass.size,
                            classes: [],
                        },
                    ];
                }

                // don't need to filter by lessonType and moduleCode because we are already in that group
                const classes = totalModuleCodeLessonTypeMap[
                    moduleCodeLessonType
                ].find(
                    (classItem) => classItem.classNo === availableClass.classNo
                );
                if (classes) classes.classes.push(availableClass);
                else
                    totalModuleCodeLessonTypeMap[moduleCodeLessonType].push({
                        classNo: availableClass.classNo,
                        lessonType: availableClass.lessonType,
                        moduleCode: availableClass.moduleCode,
                        moduleName: availableClass.moduleName,
                        size: availableClass.size,
                        classes: [availableClass],
                    });
            }
        });

        return respond(200, {
            success: true,
            data: totalModuleCodeLessonTypeMap,
        });
    }
}
