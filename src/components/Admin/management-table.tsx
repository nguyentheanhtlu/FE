import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Props = {
  title: string;
  data: Record<string, unknown>[];
  emptyMessage: string;
};

export function ManagementTable({ title, data, emptyMessage }: Props) {
  const rows = data.slice(0, 20);
  const columns = rows.length > 0 ? Object.keys(rows[0]).slice(0, 5) : [];

  return (
    <div className="rounded-[10px] border border-stroke bg-white p-4 shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card sm:p-7.5">
      <h3 className="mb-4 text-xl font-semibold text-dark dark:text-white">
        {title}
      </h3>

      {rows.length === 0 ? (
        <p className="text-dark-6">{emptyMessage}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-none bg-[#F7F9FC] dark:bg-dark-2">
              {columns.map((column) => (
                <TableHead
                  key={column}
                  className="py-3 text-sm capitalize text-dark dark:text-white"
                >
                  {column.replaceAll("_", " ")}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index} className="border-[#eee] dark:border-dark-3">
                {columns.map((column) => (
                  <TableCell key={column} className="text-dark dark:text-white">
                    {String(row[column] ?? "-")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
