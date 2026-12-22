import FellowSchoolsDatatableSkeleton from "#/components/common/fellow/fellow-schools-datatable-skeleton";
import { ImplementerRole } from "#/db/enums";

export default function TableSkeleton() {
  return (
    <div className="container w-full grow py-7">
      <FellowSchoolsDatatableSkeleton role={ImplementerRole.SUPERVISOR} />
    </div>
  );
}
