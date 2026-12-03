import type { Model, Query } from 'mongoose'

export const buildQuery = <T>(model: Model<T>, queryParams: Record<string, any>) => {
  const builder = {
    modelQuery: model.find() as Query<T[], T>,

    search(searchableFields: string[]) {
      if (queryParams.searchTerm && searchableFields.length > 0) {
        this.modelQuery = this.modelQuery.find({
          $or: searchableFields.map((field) => ({
            [field]: { $regex: queryParams.searchTerm, $options: 'i' },
          })),
        })
      }
      return this
    },

    filter() {
      const queryObj = { ...queryParams }
      const excludeFields = ['searchTerm', 'sort', 'limit', 'page', 'fields']
      excludeFields.forEach((el) => delete queryObj[el])

      let queryStr = JSON.stringify(queryObj)
      queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, (match) => `$${match}`)

      this.modelQuery = this.modelQuery.find(JSON.parse(queryStr))
      return this
    },

    sort() {
      const sortBy = queryParams.sort?.split(',')?.join(' ') || '-createdAt'
      this.modelQuery = this.modelQuery.sort(sortBy)
      return this
    },

    paginate() {
      const page = Number(queryParams.page) || 1
      const limit = Number(queryParams.limit) || 10
      const skip = (page - 1) * limit
      this.modelQuery = this.modelQuery.skip(skip).limit(limit)
      return this
    },

    fields(fieldsStr?: string) {
      const fields = (fieldsStr || queryParams.fields)?.split(',')?.join(' ') || '-__v'
      this.modelQuery = this.modelQuery.select(fields)
      return this
    },

    async execute() {
      const filters = this.modelQuery.getFilter()
      const [data, total] = await Promise.all([
        this.modelQuery.exec(),
        model.countDocuments(filters),
      ])

      const page = Number(queryParams.page) || 1
      const limit = Number(queryParams.limit) || 10

      return {
        data,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      }
    },
  }

  return builder
}
