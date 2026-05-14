const XLSX = require('../vendor/xlsx.full.min.js');
const Spreadsheet = require('../models/Spreadsheet');

const HEADER_ROW = 0;
const FIRST_DATA_ROW = 1;
const ABSENT_CREDIT_HOURS_COLUMN = 3; // D
const LEAVE_HEADER_COLUMN = 4; // E
const FIRST_ATTENDANCE_COLUMN = 5; // F
const ABSENT_CREDIT_HOURS = 1.5;

const normalizeRollNumber = (value) => String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[‐‑‒–—]/g, '-')
    .replace(/\s+/g, '');

const formatSheetDate = (dateValue) => {
    const date = new Date(dateValue);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
};

const readWorkbook = (buffer) => XLSX.read(buffer, { type: 'buffer', cellDates: false });

const writeWorkbook = (workbook) => {
    const output = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    return Buffer.isBuffer(output) ? output : Buffer.from(output);
};

const getFirstWorksheet = (workbook) => {
    const sheetName = workbook.SheetNames[0];
    return { sheetName, worksheet: workbook.Sheets[sheetName] };
};

const getRange = (worksheet) => {
    if (!worksheet['!ref']) {
        worksheet['!ref'] = 'A1:A1';
    }

    return XLSX.utils.decode_range(worksheet['!ref']);
};

const setRange = (worksheet, range) => {
    worksheet['!ref'] = XLSX.utils.encode_range(range);
};

const getCellValue = (worksheet, row, column) => {
    const cell = worksheet[XLSX.utils.encode_cell({ r: row, c: column })];
    return cell ? cell.v : undefined;
};

const setCellValue = (worksheet, row, column, value) => {
    worksheet[XLSX.utils.encode_cell({ r: row, c: column })] = { t: 's', v: value };
    const range = getRange(worksheet);
    range.e.r = Math.max(range.e.r, row);
    range.e.c = Math.max(range.e.c, column);
    setRange(worksheet, range);
};

const setNumberCellValue = (worksheet, row, column, value) => {
    worksheet[XLSX.utils.encode_cell({ r: row, c: column })] = { t: 'n', v: value };
    const range = getRange(worksheet);
    range.e.r = Math.max(range.e.r, row);
    range.e.c = Math.max(range.e.c, column);
    setRange(worksheet, range);
};

const ensureLeaveHeader = (worksheet) => {
    const currentValue = String(getCellValue(worksheet, HEADER_ROW, LEAVE_HEADER_COLUMN) || '').trim();
    if (!currentValue) {
        setCellValue(worksheet, HEADER_ROW, LEAVE_HEADER_COLUMN, 'L');
    }
};

const getAbsentCreditHours = (worksheet, row) => {
    const value = Number(getCellValue(worksheet, row, ABSENT_CREDIT_HOURS_COLUMN));
    return Number.isFinite(value) ? value : 0;
};

const adjustAbsentCreditHours = (worksheet, row, previousStatus, nextStatus) => {
    const wasAbsent = String(previousStatus || '').trim().toUpperCase() === 'A';
    const isAbsent = String(nextStatus || '').trim().toUpperCase() === 'A';

    if (wasAbsent === isAbsent) return;

    const currentHours = getAbsentCreditHours(worksheet, row);
    const nextHours = isAbsent
        ? currentHours + ABSENT_CREDIT_HOURS
        : Math.max(0, currentHours - ABSENT_CREDIT_HOURS);

    setNumberCellValue(worksheet, row, ABSENT_CREDIT_HOURS_COLUMN, nextHours);
};

const setAttendanceCellValue = (worksheet, row, column, value) => {
    const previousValue = getCellValue(worksheet, row, column);
    setCellValue(worksheet, row, column, value);
    adjustAbsentCreditHours(worksheet, row, previousValue, value);
};

const findRollColumn = (worksheet) => {
    const range = getRange(worksheet);

    for (let column = range.s.c; column <= range.e.c; column += 1) {
        const value = String(getCellValue(worksheet, HEADER_ROW, column) || '').toLowerCase();
        if (value.includes('roll')) {
            return column;
        }
    }

    return 1; // Default to column B, matching the shared sheet.
};

const countStudentRows = (worksheet, rollColumn) => {
    const range = getRange(worksheet);
    let count = 0;

    for (let row = FIRST_DATA_ROW; row <= range.e.r; row += 1) {
        if (normalizeRollNumber(getCellValue(worksheet, row, rollColumn))) {
            count += 1;
        }
    }

    return count;
};

const findDateColumn = (worksheet, sheetDate) => {
    const range = getRange(worksheet);

    for (let column = FIRST_ATTENDANCE_COLUMN; column <= range.e.c; column += 1) {
        const value = getCellValue(worksheet, HEADER_ROW, column);
        if (String(value || '').trim() === sheetDate) {
            return column;
        }
    }

    return null;
};

const ensureDateColumn = (worksheet, sheetDate) => {
    const existingColumn = findDateColumn(worksheet, sheetDate);
    if (existingColumn !== null) {
        return existingColumn;
    }

    const range = getRange(worksheet);
    const column = Math.max(range.e.c + 1, FIRST_ATTENDANCE_COLUMN);
    setCellValue(worksheet, HEADER_ROW, column, sheetDate);
    return column;
};

const findRollRow = (worksheet, rollColumn, rollNumber) => {
    const range = getRange(worksheet);
    const normalizedRollNumber = normalizeRollNumber(rollNumber);

    for (let row = FIRST_DATA_ROW; row <= range.e.r; row += 1) {
        if (normalizeRollNumber(getCellValue(worksheet, row, rollColumn)) === normalizedRollNumber) {
            return row;
        }
    }

    return null;
};

const withSpreadsheetWorkbook = async (classId, updater) => {
    const spreadsheet = await Spreadsheet.findOne({ classId });
    if (!spreadsheet) return null;

    const workbook = readWorkbook(spreadsheet.data);
    const { sheetName, worksheet } = getFirstWorksheet(workbook);
    ensureLeaveHeader(worksheet);
    const result = await updater({ spreadsheet, workbook, sheetName, worksheet });

    spreadsheet.sheetName = sheetName;
    spreadsheet.data = writeWorkbook(workbook);
    await spreadsheet.save();

    return result;
};

const inspectWorkbook = (buffer) => {
    const workbook = readWorkbook(buffer);
    const { sheetName, worksheet } = getFirstWorksheet(workbook);
    ensureLeaveHeader(worksheet);
    const rollColumn = findRollColumn(worksheet);
    const studentRows = countStudentRows(worksheet, rollColumn);

    return {
        workbook,
        sheetName,
        rollColumn,
        studentRows,
        data: writeWorkbook(workbook)
    };
};

const ensureSessionDateColumn = async (classId, sessionDate) => {
    const sheetDate = formatSheetDate(sessionDate);

    return withSpreadsheetWorkbook(classId, async ({ spreadsheet, worksheet }) => {
        ensureDateColumn(worksheet, sheetDate);
        spreadsheet.lastSessionDate = sheetDate;
        return { sheetDate };
    });
};

const markStudentPresent = async (classId, rollNumber, sessionDate) => {
    if (!rollNumber) return null;
    const sheetDate = formatSheetDate(sessionDate);

    return withSpreadsheetWorkbook(classId, async ({ worksheet, spreadsheet }) => {
        const dateColumn = ensureDateColumn(worksheet, sheetDate);
        const row = findRollRow(worksheet, spreadsheet.rollColumn, rollNumber);

        if (row === null) {
            return { matched: false, sheetDate };
        }

        setAttendanceCellValue(worksheet, row, dateColumn, 'P');
        spreadsheet.lastSessionDate = sheetDate;

        return { matched: true, sheetDate };
    });
};

const updateStudentAttendanceStatus = async (classId, rollNumber, sessionDate, status) => {
    if (!rollNumber) return null;
    const sheetDate = formatSheetDate(sessionDate);
    const sheetStatus = status === 'present' ? 'P' : 'A';

    return withSpreadsheetWorkbook(classId, async ({ worksheet, spreadsheet }) => {
        const dateColumn = ensureDateColumn(worksheet, sheetDate);
        const row = findRollRow(worksheet, spreadsheet.rollColumn, rollNumber);

        if (row === null) {
            return { matched: false, sheetDate };
        }

        setAttendanceCellValue(worksheet, row, dateColumn, sheetStatus);
        spreadsheet.lastSessionDate = sheetDate;

        return { matched: true, sheetDate };
    });
};

const markBlankStudentsAbsent = async (classId, sessionDate) => {
    const sheetDate = formatSheetDate(sessionDate);

    return withSpreadsheetWorkbook(classId, async ({ worksheet, spreadsheet }) => {
        const range = getRange(worksheet);
        const dateColumn = ensureDateColumn(worksheet, sheetDate);
        let markedAbsent = 0;

        for (let row = FIRST_DATA_ROW; row <= range.e.r; row += 1) {
            const rollNumber = normalizeRollNumber(getCellValue(worksheet, row, spreadsheet.rollColumn));
            const currentValue = String(getCellValue(worksheet, row, dateColumn) || '').trim().toUpperCase();

            if (rollNumber && !currentValue) {
                setAttendanceCellValue(worksheet, row, dateColumn, 'A');
                markedAbsent += 1;
            }
        }

        spreadsheet.lastSessionDate = sheetDate;

        return { markedAbsent, sheetDate };
    });
};

module.exports = {
    formatSheetDate,
    inspectWorkbook,
    ensureSessionDateColumn,
    markStudentPresent,
    updateStudentAttendanceStatus,
    markBlankStudentsAbsent
};
