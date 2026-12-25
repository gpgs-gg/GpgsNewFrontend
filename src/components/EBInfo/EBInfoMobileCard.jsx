import { Link } from "react-router-dom";
import {
  Pencil,
  Save,
  CalendarDays,
  UserRound,
  ClipboardList,
} from "lucide-react";
import { TableFilePreview } from "../common/FilePreview";
import { formatDateAndTime } from "../../utils/dateFormatter";

const EBInfoMobileCard = ({
  item,
  selectedProperties,
  handleSelectProperty,
}) => {
  const latestWorkLog = item.workLogs?.length
    ? [...item.workLogs].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      )
    : [];

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm space-y-3">
      {/* HEADER */}
      <div className="flex justify-between items-start gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <input
            type="checkbox"
            checked={selectedProperties.includes(item.propertyId?._id)}
            onChange={() => handleSelectProperty(item.propertyId?._id)}
            className="w-4 h-4 mt-1 shrink-0 cursor-pointer"
          />

          <div className="min-w-0">
            <h3 className="font-bold text-gray-800 text-base">
              {item.propertyId?.propertyCode || "-"}
            </h3>

            <p className="text-xs text-gray-500 mt-1">
              EB Cycle: {item.EBCycle ?? "-"}
            </p>
          </div>
        </div>

        {item.status ? (
          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${
              item.status === "Submitted"
                ? "bg-green-100 text-green-700"
                : "bg-yellow-100 text-yellow-700"
            }`}
          >
            {item.status}
          </span>
        ) : (
          <span className="text-xs text-gray-400">-</span>
        )}
      </div>

      <div className="border-t border-gray-100" />

      {/* DETAILS */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-3">
        <div>
          <p className="text-xs text-gray-500">Sub Meter Details</p>
          <p className="text-sm font-medium text-gray-800 break-words">
            {item.SubMeterDetails || "-"}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">EB Caln Date</p>
          <p className="text-sm font-medium text-gray-800">
            {item.EBCalnDate ?? "-"}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Flat Units</p>
          <p className="text-sm font-medium text-gray-800">
            {item.flatUnits ?? "-"}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Flat EB</p>
          <p className="text-sm font-medium text-gray-800">
            {item.flatEB ?? "-"}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Assignee</p>
          <p className="text-sm font-medium text-gray-800 break-words">
            {item.assignee || "-"}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Reviewer</p>
          <p className="text-sm font-medium text-gray-800 break-words">
            {item.reviewer || "-"}
          </p>
        </div>
      </div>

      <div className="border-t border-gray-100" />

      {/* ATTACHMENT */}
      <div>
        <p className="text-xs text-gray-500 mb-1">Attachment</p>
        <TableFilePreview files={item.attachment} />
      </div>

      {/* WORK LOG */}
      <div className="bg-gray-50 rounded-lg p-3">
        <div className="flex items-center gap-2 mb-2">
          <ClipboardList size={15} className="text-gray-500" />
          <span className="text-xs font-semibold text-gray-700">Work Log</span>
        </div>

        {latestWorkLog.length > 0 ? (
          <div className="space-y-2">
            {latestWorkLog.map((log, index) => (
              <div key={log._id || index}>
                <p className="text-xs text-gray-500">
                  {log.createdBy}
                  {" • "}
                  {formatDateAndTime(log.createdAt)}
                </p>

                <p className="text-sm text-gray-700 mt-1 whitespace-pre-line break-words">
                  {log.message}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400">No work logs</p>
        )}
      </div>

      {/* ACTIONS */}
      <div className="border-t border-gray-100 pt-3 flex justify-end">
        {item.monthlyRecordId ? (
          <Link
            to={`/eb-info/edit/${item.monthlyRecordId}`}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-yellow-100 text-yellow-700 text-sm font-medium"
          >
            <Pencil size={15} />
            Update
          </Link>
        ) : (
          <Link
            to="/eb-info/create"
            state={{
              propertyId: item.propertyId,
              billingMonth: item.billingMonth,
              EBCycle: item.EBCycle,
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-green-100 text-green-700 text-sm font-medium"
          >
            <Save size={15} />
            Create
          </Link>
        )}
      </div>
    </div>
  );
};

export default EBInfoMobileCard;